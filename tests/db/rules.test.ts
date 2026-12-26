/**
 * Runs against a real Supabase stack (local by default) using only the publishable key, so it
 * exercises exactly what a hostile client could do.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database, TablesInsert } from "@/lib/supabase/database.types";

config({ path: ".env.local", quiet: true });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/127\.0\.0\.1|localhost/.test(url) && !process.env.ALLOW_REMOTE_DB_TESTS) throw new Error("Database tests create users. Point them at a local stack.");
type Db = SupabaseClient<Database>;
type User = { db: Db; id: string };
const client = (): Db => createClient<Database>(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });

async function newUser(): Promise<User> {
  const db = client();
  const { data, error } = await db.auth.signUp({ email: `t-${crypto.randomUUID()}@example.test`, password: "password-123" });
  if (error || !data.session) throw error ?? new Error("Local email confirmations must be off.");
  return { db, id: data.user!.id };
}
const character = async (u: User, extra: Partial<TablesInsert<"characters">> = {}) =>
  (await u.db.from("characters").insert({ name: "Test", base_identity_prompt: "A person", ...extra }).select("*").single().throwOnError()).data;
const assetRow = (u: User, characterId: string | null, extra: Partial<TablesInsert<"image_assets">> = {}): TablesInsert<"image_assets"> => {
  const id = crypto.randomUUID();
  return { id, character_id: characterId, storage_path: `${u.id}/${id}/original.png`, thumbnail_path: `${u.id}/${id}/thumb`, file_name: "a.png", mime_type: "image/png", size_bytes: 1, width: 1, height: 1, ...extra };
};
const asset = async (u: User, characterId: string | null, extra = {}) =>
  (await u.db.from("image_assets").insert(assetRow(u, characterId, extra)).select("*").single().throwOnError()).data;
const canonicalAsset = async (u: User, characterId: string) => {
  const a = await asset(u, characterId);
  await u.db.from("image_assets").update({ approval_status: "canonical" }).eq("id", a.id).throwOnError();
  return a;
};
const lock = (u: User, characterId: string, ids: string[]) => u.db.rpc("lock_character_identity", { p_character_id: characterId, p_asset_ids: ids, p_revision_notes: "n" });

let alice: User;
let bob: User;
beforeAll(async () => { [alice, bob] = await Promise.all([newUser(), newUser()]); });

describe("tenancy", () => {
  it("hides rows from other users and from anonymous visitors", async () => {
    const c = await character(alice);
    expect((await bob.db.from("characters").select("id").eq("id", c.id)).data).toEqual([]);
    expect((await bob.db.from("character_catalogue").select("id").eq("id", c.id)).data).toEqual([]);
    expect((await bob.db.from("characters").update({ name: "x" }).eq("id", c.id).select("id")).data).toEqual([]);
    expect((await bob.db.from("characters").delete().eq("id", c.id).select("id")).data).toEqual([]);
    expect((await client().from("characters").select("id")).error).not.toBeNull();
  });
  it("rejects rows owned by, or linked to, someone else", async () => {
    const c = await character(alice);
    expect((await bob.db.from("characters").insert({ name: "x", user_id: alice.id })).error).not.toBeNull();
    expect((await bob.db.from("image_assets").insert(assetRow(bob, c.id))).error?.code).toBe("23503");
    expect((await bob.db.from("image_assets").insert({ ...assetRow(bob, null), storage_path: `${alice.id}/x/original.png` })).error).not.toBeNull();
    expect((await lock(bob, c.id, [crypto.randomUUID()])).error).not.toBeNull();
    expect((await bob.db.rpc("duplicate_character", { p_character_id: c.id })).error).not.toBeNull();
  });
  it("keeps stored files private to their owner", async () => {
    const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" });
    const path = `${alice.id}/${crypto.randomUUID()}/original.png`;
    const files = (u: { db: Db }) => u.db.storage.from("character-assets");
    expect((await files(alice).upload(path, png)).error).toBeNull();
    expect((await files(bob).createSignedUrl(path, 60)).error).not.toBeNull();
    expect((await files(bob).download(path)).error).not.toBeNull();
    expect((await files(bob).upload(`${alice.id}/x/original.png`, png)).error).not.toBeNull();
    expect((await files(alice).upload(`${alice.id}/x/page.html`, new Blob(["<b>"], { type: "text/html" }))).error).not.toBeNull();
    await files(bob).remove([path]);
    expect((await files(alice).download(path)).error).toBeNull();
    await files(alice).remove([path]);
  });
});

describe("canonical status", () => {
  it("is never assigned at creation", async () => {
    const c = await character(alice);
    expect((await alice.db.from("image_assets").insert(assetRow(alice, c.id, { approval_status: "canonical" }))).error?.code).toBe("P0001");
    expect((await asset(alice, c.id, { source: "generated", approval_status: "canonical" })).approval_status).toBe("unreviewed");
    expect((await asset(alice, c.id, { source: "generated", approval_status: "approved" })).approval_status).toBe("unreviewed");
  });
  it("needs a character and resets when the image moves", async () => {
    const [one, two] = await Promise.all([character(alice), character(alice)]);
    const loose = await asset(alice, null);
    expect((await alice.db.from("image_assets").update({ approval_status: "canonical" }).eq("id", loose.id)).error).not.toBeNull();
    const a = await canonicalAsset(alice, one.id);
    const moved = await alice.db.from("image_assets").update({ character_id: two.id }).eq("id", a.id).select("approval_status").single();
    expect(moved.data?.approval_status).toBe("unreviewed");
  });
});

describe("identity lock", () => {
  it("requires canonical references and a base prompt", async () => {
    const c = await character(alice);
    const plain = await asset(alice, c.id);
    expect((await lock(alice, c.id, [])).error?.message).toMatch(/at least one/);
    expect((await lock(alice, c.id, [plain.id])).error?.message).toMatch(/canonical/);
    const bare = await character(alice, { base_identity_prompt: "" });
    expect((await lock(alice, bare.id, [(await canonicalAsset(alice, bare.id)).id])).error?.message).toMatch(/base identity prompt/);
  });
  it("cannot be faked by writing to the tables", async () => {
    const c = await character(alice);
    expect((await alice.db.from("characters").update({ status: "identity_locked" }).eq("id", c.id)).error).not.toBeNull();
    expect((await alice.db.from("character_identity_versions").insert({ character_id: c.id, version_number: 1, base_identity_prompt: "x" })).error).not.toBeNull();
  });
  it("snapshots, freezes, and versions the identity", async () => {
    const c = await character(alice);
    await alice.db.from("character_appearance").update({ eye_color: "Hazel" }).eq("character_id", c.id).throwOnError();
    const a = await canonicalAsset(alice, c.id);
    const first = (await lock(alice, c.id, [a.id]).throwOnError()).data!;
    const versions = alice.db.from("character_identity_versions");

    // Frozen while locked
    expect((await alice.db.from("character_appearance").update({ eye_color: "Blue" }).eq("character_id", c.id)).error?.code).toBe("P0001");
    expect((await alice.db.from("characters").update({ base_identity_prompt: "z" }).eq("id", c.id)).error?.code).toBe("P0001");
    expect((await lock(alice, c.id, [a.id])).error?.message).toMatch(/already locked/);
    // Immutable history, apart from the notes
    expect((await versions.update({ eye_color: "Blue" }).eq("id", first)).error).not.toBeNull();
    expect((await versions.delete().eq("id", first)).error).not.toBeNull();
    expect((await alice.db.from("identity_version_assets").delete().eq("identity_version_id", first)).error).not.toBeNull();
    expect((await versions.update({ revision_notes: "edited" }).eq("id", first)).error).toBeNull();
    expect((await alice.db.from("image_assets").delete().eq("id", a.id)).error?.code).toBe("23503");

    // A new revision leaves the first one alone
    await alice.db.from("characters").update({ status: "in_development", current_identity_version_id: null }).eq("id", c.id).throwOnError();
    await alice.db.from("character_appearance").update({ eye_color: "Blue" }).eq("character_id", c.id).throwOnError();
    await lock(alice, c.id, [a.id]).throwOnError();
    const { data } = await versions.select("version_number, eye_color").eq("character_id", c.id).order("version_number");
    expect(data).toEqual([{ version_number: 1, eye_color: "Hazel" }, { version_number: 2, eye_color: "Blue" }]);

    // The whole character can still be deleted
    expect((await alice.db.from("characters").delete().eq("id", c.id)).error).toBeNull();
    expect((await alice.db.from("image_assets").select("id").eq("id", a.id)).data).toEqual([]);
  });
});

describe("other rules", () => {
  it("records prompt history only when the text changes", async () => {
    const prompts = alice.db.from("prompt_templates");
    const p = (await prompts.insert({ name: "Light", category: "lighting", content: "one" }).select("id").single().throwOnError()).data;
    await prompts.update({ is_favorite: true }).eq("id", p.id).throwOnError();
    await prompts.update({ content: "two" }).eq("id", p.id).throwOnError();
    const { data } = await alice.db.from("prompt_versions").select("version_number, content").eq("template_id", p.id).order("version_number");
    expect(data).toEqual([{ version_number: 1, content: "one" }, { version_number: 2, content: "two" }]);
    expect((await alice.db.from("prompt_versions").update({ content: "x" }).eq("template_id", p.id)).error).not.toBeNull();
  });
  it("keeps one active sheet per character", async () => {
    const c = await character(alice);
    const sheets = (await alice.db.from("character_sheets").insert([
      { character_id: c.id, name: "a", version_number: 1, is_active: true }, { character_id: c.id, name: "b", version_number: 2, is_active: false },
    ]).select("id, version_number").order("version_number").throwOnError()).data;
    expect((await alice.db.from("character_sheets").update({ is_active: true }).eq("id", sheets[1].id)).error?.code).toBe("23505");
    await alice.db.rpc("activate_character_sheet", { p_sheet_id: sheets[1].id }).throwOnError();
    expect((await alice.db.from("character_sheets").select("id").eq("character_id", c.id).eq("is_active", true)).data).toEqual([{ id: sheets[1].id }]);
  });
  it("duplicates a profile without its identity", async () => {
    const c = await character(alice, { name: "Original", status: "in_development" });
    await alice.db.rpc("set_entity_tags", { p_entity: "character", p_id: c.id, p_names: ["Hero", "hero ", "lead"] }).throwOnError();
    await lock(alice, c.id, [(await canonicalAsset(alice, c.id)).id]).throwOnError();
    const id = (await alice.db.rpc("duplicate_character", { p_character_id: c.id }).throwOnError()).data!;
    const copy = (await alice.db.from("character_catalogue").select("name, status, is_locked, image_count, tag_names").eq("id", id).single()).data;
    expect(copy).toEqual({ name: "Original (copy)", status: "draft", is_locked: false, image_count: 0, tag_names: ["hero", "lead"] });
  });
});

describe("generation limit", () => {
  const start = (u: User, characterId: string, count: number, limit = 5) => u.db.rpc("start_generation", {
    p_character_id: characterId, p_provider: "google", p_model: "m", p_prompt: "p", p_negative_prompt: "",
    p_aspect_ratio: "1:1", p_quality: "standard", p_image_count: count, p_daily_limit: limit,
  });
  it("holds under simultaneous requests and cannot be reset by the user", async () => {
    const u = await newUser();
    const c = await character(u);
    const results = await Promise.all(Array.from({ length: 6 }, () => start(u, c.id, 2)));
    expect(results.filter((r) => !r.error)).toHaveLength(2);
    expect(results.find((r) => r.error)?.error?.message).toContain("over your limit");

    const jobId = results.find((r) => r.data)!.data!;
    expect((await u.db.from("generation_jobs").delete().eq("id", jobId)).error).not.toBeNull();
    expect((await u.db.from("generation_jobs").update({ image_count: 1 }).eq("id", jobId)).error).not.toBeNull();
    await u.db.from("characters").delete().eq("id", c.id).throwOnError();
    const other = await character(u);
    expect((await start(u, other.id, 2)).error?.message).toContain("You have 1 left");
  });
  it("keeps jobs and characters private to their owner", async () => {
    const c = await character(alice);
    expect((await start(bob, c.id, 1)).error?.code).toBe("23503");
    const { data: jobId } = await start(alice, c.id, 1);
    expect((await bob.db.from("generation_jobs").select("id").eq("id", jobId!)).data).toEqual([]);
    await bob.db.rpc("finish_generation", { p_job_id: jobId!, p_asset_ids: [] });
    expect((await alice.db.from("generation_jobs").select("status").eq("id", jobId!).single()).data?.status).toBe("running");
    expect((await start({ db: client(), id: "" }, c.id, 1)).error).not.toBeNull();
  });
});
