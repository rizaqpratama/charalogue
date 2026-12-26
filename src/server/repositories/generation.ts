import "server-only";
import type { LibraryImage } from "@/lib/images/types";
import type { Tables } from "@/lib/supabase/database.types";
import type { Db } from "@/lib/supabase/server";
import { unwrap } from "@/server/action";
import { getImagesByIds } from "./images";

export type StudioCharacter = {
  id: string; name: string; basePrompt: string;
  /** The locked version these references come from, if the identity is locked. */
  version: number | null;
  referenceIds: string[];
};

/** Characters with the references that define them: the locked snapshot, or else canonical images. */
export async function listStudioCharacters(db: Db): Promise<StudioCharacter[]> {
  const [characters, canonical] = await Promise.all([
    db.from("characters")
      .select("id,name,base_identity_prompt,version:character_identity_versions!characters_current_identity_version_id_user_id_fkey(version_number,identity_version_assets(asset_id,position))")
      .neq("status", "archived").order("name"),
    db.from("image_assets").select("id,character_id").eq("approval_status", "canonical").order("created_at"),
  ]);
  const images = unwrap(canonical);
  return unwrap(characters).map((c) => {
    const version = Array.isArray(c.version) ? (c.version[0] ?? null) : c.version;
    return {
      id: c.id, name: c.name, basePrompt: c.base_identity_prompt, version: version?.version_number ?? null,
      referenceIds: version
        ? [...version.identity_version_assets].sort((a, b) => a.position - b.position).map((a) => a.asset_id)
        : images.filter((i) => i.character_id === c.id).map((i) => i.id),
    };
  });
}

export type GenerationJob = Pick<
  Tables<"generation_jobs">, "id" | "provider" | "model" | "prompt" | "aspect_ratio" | "image_count" | "error" | "created_at"
> & { status: "running" | "succeeded" | "failed"; character_name: string | null; images: LibraryImage[] };
export type GenerationHistory = { jobs: GenerationJob[]; used: number };

const DAY_MS = 24 * 60 * 60 * 1000;
/** Longer than a request may live, so a job still running after this was cut off. */
const STALE_MS = 6 * 60 * 1000;

export async function getGenerationHistory(db: Db): Promise<GenerationHistory> {
  const [recent, usage] = await Promise.all([
    db.from("generation_jobs")
      .select("id,provider,model,prompt,aspect_ratio,image_count,status,error,created_at,result_asset_ids,characters(name)")
      .order("created_at", { ascending: false }).limit(20),
    db.from("generation_jobs").select("image_count").gt("created_at", new Date(Date.now() - DAY_MS).toISOString()),
  ]);
  const rows = unwrap(recent);
  const images = await getImagesByIds(db, rows.flatMap((r) => r.result_asset_ids));
  return {
    used: unwrap(usage).reduce((sum, r) => sum + r.image_count, 0),
    jobs: rows.map(({ characters, result_asset_ids, status, error, ...row }) => {
      const cutOff = status === "running" && Date.now() - Date.parse(row.created_at) > STALE_MS;
      return {
        ...row,
        status: cutOff ? "failed" : (status as GenerationJob["status"]),
        error: cutOff ? "The server stopped before this finished. Try again." : error,
        character_name: characters?.name ?? null,
        images: result_asset_ids.flatMap((id) => images.get(id) ?? []),
      };
    }),
  };
}
