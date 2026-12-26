/**
 * Optional demo content. Signs in as SEED_EMAIL and writes through the same row level security
 * as the app, so it needs no elevated key and cannot touch anyone else's data.
 */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import sharp from "sharp";
import type { Database, TablesInsert } from "../src/lib/supabase/database.types";

config({ path: ".env.local", quiet: true });

const need = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} in .env.local before seeding.`);
  return value;
};
const db = createClient<Database>(need("NEXT_PUBLIC_SUPABASE_URL"), need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), { auth: { persistSession: false } });
const BUCKET = "character-assets";

function ok<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (result.error) throw new Error(result.error.message);
  return result.data as NonNullable<T>;
}

// Flat illustrated portraits, drawn here so the repository ships no image files. --------------------

type Look = { skin: string; shade: string; hair: string; eyes: string; coat: string; collar: string; back: [string, string]; style: "bob" | "crop" | "long"; mark?: "scar" | "freckles" };
type Shot = { width: number; height: number; zoom: number; x: number; y: number; turn: number; back?: [string, string]; mood?: "smile" | "flat"; rear?: boolean };

function portrait(l: Look, s: Shot): Buffer {
  const [top, bottom] = s.back ?? l.back;
  const t = s.turn;
  const hairBack = {
    bob: `<path d="M-92 -20 C-104 -128 104 -128 92 -20 L98 62 C70 84 -70 84 -98 62 Z"/>`,
    crop: `<path d="M-80 -26 C-92 -124 92 -124 80 -26 L74 6 L-74 6 Z"/>`,
    long: `<path d="M-92 -20 C-106 -132 106 -132 92 -20 C96 80 122 150 108 214 L-108 214 C-122 150 -96 80 -92 -20 Z"/>`,
  }[l.style];
  const fringe = {
    bob: `<path d="M-80 -10 C-84 -112 84 -112 80 -10 C64 -40 42 -56 6 -58 C-30 -56 -62 -44 -80 -10 Z"/>`,
    crop: `<path d="M-77 -22 C-84 -108 84 -108 77 -22 C66 -50 52 -62 30 -58 C-6 -78 -48 -60 -77 -22 Z"/>`,
    long: `<path d="M-80 0 C-90 -112 90 -112 80 0 C70 -40 44 -66 -14 -76 C-26 -48 -58 -36 -80 0 Z"/>`,
  }[l.style];
  const face = s.rear ? "" : `
    <path d="M-72 -28 C-72 52 -38 92 0 94 C38 92 72 52 72 -28 C68 -92 -68 -92 -72 -28 Z" fill="${l.skin}"/>
    <path d="M${10 + t} 92 C46 84 72 46 72 -28 L60 -44 C62 0 50 56 ${10 + t} 92 Z" fill="${l.shade}" opacity=".55"/>
    <g transform="translate(${t} 0)">
      <g stroke="${l.hair}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M-46 -22 Q-32 -31 -16 -24"/><path d="M16 -24 Q32 -31 46 -22"/></g>
      <g fill="#f6f1ec"><path d="M-46 -4 Q-31 -17 -16 -4 Q-31 6 -46 -4Z"/><path d="M16 -4 Q31 -17 46 -4 Q31 6 16 -4Z"/></g>
      <g fill="${l.eyes}"><circle cx="${-31 + t * 0.1}" cy="-5" r="7"/><circle cx="${31 + t * 0.1}" cy="-5" r="7"/></g>
      <g fill="#17131a"><circle cx="${-31 + t * 0.1}" cy="-5" r="3.2"/><circle cx="${31 + t * 0.1}" cy="-5" r="3.2"/></g>
      <path d="M2 0 Q12 24 8 32 Q0 38 -8 33" fill="none" stroke="${l.shade}" stroke-width="4" stroke-linecap="round"/>
      <path d="${s.mood === "smile" ? "M-22 54 Q0 74 22 54 Q0 60 -22 54Z" : "M-19 57 Q0 51 19 57 Q0 69 -19 57Z"}" fill="#9d4f4b"/>
      ${l.mark === "scar" ? `<path d="M36 -36 L26 -14" stroke="${l.shade}" stroke-width="4" stroke-linecap="round"/>` : ""}
      ${l.mark === "freckles" ? [[-40, 20], [-30, 26], [-22, 18], [24, 19], [33, 26], [42, 19]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${l.shade}"/>`).join("") : ""}
    </g><g fill="${l.hair}">${fringe}</g>`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s.width}" height="${s.height}">
    <defs><linearGradient id="b" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#b)"/>
    <g transform="translate(${s.width * s.x} ${s.height * s.y}) scale(${s.zoom})">
      <g fill="${l.hair}">${hairBack}</g>
      <path d="M-34 60 L-34 128 L34 128 L34 60 Z" fill="${l.shade}"/>
      <path d="M-190 760 C-196 260 -176 160 -120 142 L-34 116 Q0 150 34 116 L120 142 C176 160 196 260 190 760 Z" fill="${l.coat}"/>
      <path d="M-46 112 L0 176 L46 112 L62 124 L14 232 L-14 232 L-62 124 Z" fill="${l.collar}"/>
      ${face}${s.rear ? `<g fill="${l.hair}">${hairBack}</g>` : ""}
    </g></svg>`);
}

const SHOTS: Record<string, Shot> = {
  "Face close-up": { width: 1000, height: 1250, zoom: 4.4, x: 0.5, y: 0.5, turn: 0 },
  "Front view": { width: 1000, height: 1400, zoom: 2.7, x: 0.5, y: 0.34, turn: 0 },
  "Three-quarter view": { width: 1000, height: 1400, zoom: 2.7, x: 0.48, y: 0.34, turn: 15 },
  "Back view": { width: 1000, height: 1400, zoom: 2.7, x: 0.5, y: 0.34, turn: 0, rear: true },
  "Harbor at dusk": { width: 1600, height: 1000, zoom: 2.1, x: 0.5, y: 0.42, turn: 11, back: ["#2c3550", "#c57b5a"] },
  "Morning light": { width: 1200, height: 1200, zoom: 2.9, x: 0.55, y: 0.4, turn: -11, back: ["#e6d3b1", "#93a69c"], mood: "smile" },
};

async function image(userId: string, characterId: string, look: Look, title: string, status: "unreviewed" | "approved", extra: Partial<TablesInsert<"image_assets">> = {}) {
  const shot = SHOTS[title];
  const id = randomUUID();
  const [original, thumb] = await Promise.all([
    sharp(portrait(look, shot)).jpeg({ quality: 88 }).toBuffer(),
    sharp(portrait(look, shot)).resize(720, 720, { fit: "inside" }).webp({ quality: 82 }).toBuffer(),
  ]);
  const paths = { storage_path: `${userId}/${id}/original.jpg`, thumbnail_path: `${userId}/${id}/thumb` };
  ok(await db.storage.from(BUCKET).upload(paths.storage_path, original, { contentType: "image/jpeg" }));
  ok(await db.storage.from(BUCKET).upload(paths.thumbnail_path, thumb, { contentType: "image/webp" }));
  ok(await db.from("image_assets").insert({
    id, character_id: characterId, ...paths, file_name: `${title.toLowerCase().replace(/\W+/g, "-")}.jpg`, mime_type: "image/jpeg",
    size_bytes: original.length, width: shot.width, height: shot.height, title, approval_status: status, art_style: "Flat illustration", ...extra,
  }).select("id").single());
  return id;
}

async function main() {
  const email = need("SEED_EMAIL");
  const password = need("SEED_PASSWORD");
  let session = await db.auth.signInWithPassword({ email, password });
  if (session.error) {
    const created = await db.auth.signUp({ email, password, options: { data: { display_name: "Demo Creator" } } });
    if (created.error) throw new Error(created.error.message);
    if (!created.data.session) throw new Error("Confirm the seed account's email address, then run this again.");
    session = await db.auth.signInWithPassword({ email, password });
  }
  const userId = session.data.user!.id;
  const existing = await db.from("characters").select("id", { count: "exact", head: true });
  if (existing.count) return console.log("This account already has characters, so nothing was seeded.");

  const universe = ok(await db.from("universes").insert({
    name: "The Saltmarsh Line", genre: "Coastal mystery",
    description: "A chain of tidal towns joined by one failing railway, where the sea returns things people meant to lose.",
    worldbuilding_notes: "The line floods twice a day. Stationmasters keep two clocks: one for trains, one for tides.\n\nNobody in Saltmarsh throws anything into the water. It comes back, and it comes back to the wrong person.",
  }).select("id").single());
  ok(await db.from("universe_locations").insert([
    { universe_id: universe.id, name: "Verrin Halt", description: "Last station before the causeway. The platform is under water at spring tide." },
    { universe_id: universe.id, name: "The Lamp Room", description: "Signal repair workshop above the harbor office. Smells of paraffin and hot brass." },
  ]).select("id"));
  ok(await db.from("universe_events").insert([
    { universe_id: universe.id, title: "The causeway sinks", date_label: "Year 0", position: 0, description: "Forty meters of track vanish in one night." },
    { universe_id: universe.id, title: "Mara returns to Verrin", date_label: "Year 19, autumn", position: 1 },
    { universe_id: universe.id, title: "The 4:10 arrives empty", date_label: "Year 19, first frost", position: 2, description: "Every lamp is lit and every door is locked from the inside." },
  ]).select("id"));

  const cast: { look: Look; character: TablesInsert<"characters">; appearance: Omit<TablesInsert<"character_appearance">, "character_id">; tags: string[]; shots: string[] }[] = [
    {
      look: { skin: "#d9a37e", shade: "#a86f52", hair: "#241d26", eyes: "#6d7f4e", coat: "#47513f", collar: "#ddd2bd", back: ["#7d8b8a", "#3f4a50"], style: "bob", mark: "scar" },
      character: {
        name: "Mara Ellison", alias: "Lamplighter", short_description: "Signal engineer who came home to fix one lamp and found the whole line wrong.", fictional_age: "34", gender: "Woman", nationality: "Verrin",
        occupation: "Signal engineer", height_cm: 171, mbti: "ISTP", status: "in_development", is_favorite: true,
        personality: "Dry, patient, allergic to ceremony. Notices sounds before faces.",
        biography: "Trained on the inland network, Mara repairs signal lamps along the Saltmarsh Line. She keeps a notebook of every fault she cannot explain.",
        backstory: "She left Verrin at fifteen, the week after the causeway sank with her brother's train on it.", likes: "Hot tea in a flask, working locks, silence", dislikes: "Being thanked, radio static",
        base_identity_prompt: "Mara Ellison, a 34-year-old signal engineer with an oval face, dark hazel almond eyes, a small diagonal scar through her left eyebrow, and a blunt jaw-length black bob",
        custom_attributes: { "Always carries": "A brass lamp key" },
      },
      appearance: { face_shape: "Oval, defined jaw", eye_shape: "Almond", eye_color: "Dark hazel", eyebrows: "Straight, medium", nose: "Straight, rounded tip", skin_tone: "Warm tan", hair_color: "Black", hair_length: "Jaw length", hairstyle: "Blunt bob, side fringe", body_build: "Lean, strong shoulders", distinguishing_features: "Small diagonal scar through left eyebrow" },
      tags: ["protagonist", "engineer"], shots: ["Face close-up", "Front view", "Three-quarter view", "Back view", "Harbor at dusk", "Morning light"],
    },
    {
      look: { skin: "#8a5a3f", shade: "#5f3b2a", hair: "#17131a", eyes: "#3b2a20", coat: "#6b2f35", collar: "#e4d9c8", back: ["#b88f5f", "#56423a"], style: "crop" },
      character: { name: "Tobias Okafor", short_description: "Stationmaster of Verrin Halt. Keeps two clocks and one secret.", fictional_age: "52", gender: "Man", occupation: "Stationmaster", height_cm: 184, status: "draft", personality: "Warm, exact, evasive about the tide clock.", base_identity_prompt: "Tobias Okafor, a 52-year-old stationmaster with deep brown skin, close-cropped black hair and calm dark eyes" },
      appearance: { face_shape: "Square", eye_color: "Dark brown", skin_tone: "Deep brown", hair_color: "Black", hairstyle: "Close crop", body_build: "Broad" },
      tags: ["supporting"], shots: ["Front view", "Morning light"],
    },
    {
      look: { skin: "#f0cdb4", shade: "#c8937a", hair: "#a44a2a", eyes: "#4f7f8c", coat: "#2f4a5c", collar: "#c9b48a", back: ["#5e7f86", "#263a44"], style: "long", mark: "freckles" },
      character: { name: "Isolde Wren", alias: "Izzy", short_description: "Tide cartographer who maps where lost things wash ashore.", fictional_age: "28", gender: "Woman", occupation: "Cartographer", height_cm: 163, status: "draft", personality: "Quick, curious, talks with her hands.", base_identity_prompt: "Isolde Wren, a 28-year-old cartographer with long copper hair, freckles and grey-blue eyes" },
      appearance: { face_shape: "Heart", eye_color: "Grey-blue", skin_tone: "Fair", hair_color: "Copper", hair_length: "Long", distinguishing_features: "Freckles across both cheeks" },
      tags: ["supporting", "cartographer"], shots: ["Three-quarter view", "Harbor at dusk"],
    },
  ];

  const people: Record<string, { id: string; images: Record<string, string> }> = {};
  for (const { look, character, appearance, tags, shots } of cast) {
    const { id } = ok(await db.from("characters").insert(character).select("id").single());
    ok(await db.from("character_appearance").update(appearance).eq("character_id", id).select("character_id"));
    await db.rpc("set_entity_tags", { p_entity: "character", p_id: id, p_names: tags });
    await db.from("universe_characters").insert({ universe_id: universe.id, character_id: id });
    const entries = await Promise.all(shots.map(async (title) => [title, await image(userId, id, look, title, title === "Morning light" ? "unreviewed" : "approved")] as const));
    const images = Object.fromEntries(entries);
    await db.from("characters").update({ cover_asset_id: images["Harbor at dusk"] ?? entries[0][1], portrait_asset_id: entries[0][1] }).eq("id", id);
    people[character.name] = { id, images };
  }

  const mara = people["Mara Ellison"];
  ok(await db.from("universes").update({ cover_asset_id: mara.images["Harbor at dusk"] }).eq("id", universe.id).select("id"));
  const canonical = ["Face close-up", "Front view", "Three-quarter view"].map((t) => mara.images[t]);
  ok(await db.from("image_assets").update({ approval_status: "canonical" }).in("id", canonical).select("id"));
  ok(await db.rpc("lock_character_identity", { p_character_id: mara.id, p_asset_ids: canonical, p_revision_notes: "First approved look. Scar position confirmed on the left eyebrow." }));
  const sheet = ok(await db.from("character_sheets").insert({ character_id: mara.id, name: "Base turnaround", version_number: 1, is_active: true }).select("id").single());
  ok(await db.from("character_sheet_slots").insert([
    { sheet_id: sheet.id, slot: "face_closeup", asset_id: mara.images["Face close-up"] }, { sheet_id: sheet.id, slot: "front", asset_id: mara.images["Front view"] },
    { sheet_id: sheet.id, slot: "three_quarter", asset_id: mara.images["Three-quarter view"] }, { sheet_id: sheet.id, slot: "back", asset_id: mara.images["Back view"] },
  ]).select("slot"));
  const items = ok(await db.from("wardrobe_items").insert([
    { character_id: mara.id, name: "Field coat", category: "Outerwear", color: "Olive", material: "Waxed cotton", outfit_prompt: "worn olive waxed-cotton field coat with brass buttons" },
    { character_id: mara.id, name: "Linen shirt", category: "Top", color: "Cream", material: "Linen", outfit_prompt: "cream linen shirt with an open collar" },
  ]).select("id"));
  const outfit = ok(await db.from("outfits").insert({ character_id: mara.id, name: "Work on the line", occasion: "Casual", description: "Practical layers for cold platforms" }).select("id").single());
  await db.rpc("set_outfit_items", { p_outfit_id: outfit.id, p_item_ids: items.map((i) => i.id) });
  ok(await db.from("character_relationships").insert([
    { from_character_id: mara.id, to_character_id: people["Tobias Okafor"].id, type: "family", notes: "Raised her after the causeway sank." },
    { from_character_id: mara.id, to_character_id: people["Isolde Wren"].id, type: "friend" },
    { from_character_id: people["Isolde Wren"].id, to_character_id: people["Tobias Okafor"].id, type: "custom", custom_label: "Suspects" },
  ]).select("id"));
  ok(await db.from("prompt_templates").insert([
    { name: "Overcast platform light", category: "lighting", content: "soft overcast daylight, low contrast, faint warm glow from signal lamps", is_favorite: true },
    { name: "85mm portrait", category: "camera", content: "85mm lens, f/2, eye level, shallow depth of field", is_favorite: false },
    { name: "Clean anatomy", category: "negative", content: "extra fingers, distorted hands, text, watermark, asymmetrical eyes", is_favorite: false },
    { name: "Mara, listening", category: "expression", character_id: mara.id, content: "head slightly tilted, eyes unfocused, listening for something far away", is_favorite: false },
  ]).select("id"));
  const collection = ok(await db.from("collections").insert({ name: "Harbor mood", description: "Color and light for chapter one" }).select("id").single());
  ok(await db.from("collection_assets").insert([mara.images["Harbor at dusk"], people["Isolde Wren"].images["Harbor at dusk"]].map((asset_id) => ({ collection_id: collection.id, asset_id }))).select("asset_id"));
  console.log(`Seeded 3 characters. Sign in as ${email}.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
