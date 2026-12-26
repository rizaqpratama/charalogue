import "server-only";
import type { PromptCategory, RelationshipType } from "@/lib/domain";
import type { LibraryImage } from "@/lib/images/types";
import type { Tables } from "@/lib/supabase/database.types";
import type { Db } from "@/lib/supabase/server";
import { escapeLike } from "@/lib/utils";
import { unwrap } from "@/server/action";
import { getImagesByIds } from "./images";
import { signPaths } from "./storage";

// Tags -----------------------------------------------------------------------

export const listTags = async (db: Db): Promise<string[]> =>
  unwrap(await db.from("tags").select("name").order("name")).map((t) => t.name);

// Universes --------------------------------------------------------------------

export type UniverseSummary = Tables<"universes"> & { cover_url: string | null; character_count: number };

export async function listUniverses(db: Db): Promise<UniverseSummary[]> {
  const rows = unwrap(
    await db.from("universes")
      .select("*, cover:image_assets!universes_cover_asset_id_user_id_fkey(thumbnail_path), universe_characters(count)")
      .order("name"),
  );
  const urls = await signPaths(db, rows.map((r) => r.cover?.thumbnail_path));
  return rows.map(({ cover, universe_characters, ...row }) => ({
    ...row,
    cover_url: urls.get(cover?.thumbnail_path ?? "") ?? null,
    character_count: universe_characters[0]?.count ?? 0,
  }));
}

export const listUniverseOptions = async (db: Db): Promise<{ id: string; name: string }[]> =>
  unwrap(await db.from("universes").select("id,name").order("name"));

export type UniverseMember = { id: string; name: string; occupation: string | null; image_url: string | null };
export type Relationship = {
  id: string;
  from_character_id: string;
  to_character_id: string;
  type: RelationshipType;
  custom_label: string | null;
  notes: string | null;
};

export async function getUniverse(db: Db, id: string) {
  const [universe, members, locations, events] = await Promise.all([
    db.from("universes").select("*").eq("id", id).maybeSingle(),
    db.from("universe_characters")
      .select("characters(id,name,occupation,portrait:image_assets!characters_portrait_asset_id_user_id_fkey(thumbnail_path),cover:image_assets!characters_cover_asset_id_user_id_fkey(thumbnail_path))")
      .eq("universe_id", id),
    db.from("universe_locations").select("*").eq("universe_id", id).order("name"),
    db.from("universe_events").select("*").eq("universe_id", id).order("position").order("created_at"),
  ]);
  if (universe.error) throw universe.error;
  if (!universe.data) return null;

  const characters = unwrap(members).flatMap((m) => (m.characters ? [m.characters] : []));
  const memberIds = characters.map((c) => c.id);
  const pathOf = (c: (typeof characters)[number]) => (c.portrait ?? c.cover)?.thumbnail_path;
  const [urls, images, relationships] = await Promise.all([
    signPaths(db, characters.map(pathOf)),
    getImagesByIds(db, [universe.data.cover_asset_id]),
    memberIds.length
      ? db.from("character_relationships").select("id,from_character_id,to_character_id,type,custom_label,notes")
          .in("from_character_id", memberIds).in("to_character_id", memberIds).order("created_at")
      : null,
  ]);
  return {
    universe: universe.data,
    cover: images.get(universe.data.cover_asset_id ?? "") ?? null,
    members: characters
      .map((c): UniverseMember => ({
        id: c.id, name: c.name, occupation: c.occupation, image_url: urls.get(pathOf(c) ?? "") ?? null,
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    locations: unwrap(locations),
    events: unwrap(events),
    relationships: relationships ? (unwrap(relationships) as Relationship[]) : [],
  };
}

// Prompts -------------------------------------------------------------------------

export type Prompt = Tables<"prompt_templates"> & { character_name: string | null; tags: string[] };
export type PromptFilters = {
  q?: string;
  category?: PromptCategory;
  /** A character id, or "global" for prompts not tied to a character. */
  scope?: string;
  favorite?: boolean;
  tag?: string;
};

export async function listPrompts(db: Db, filters: PromptFilters = {}): Promise<Prompt[]> {
  let query = db.from("prompt_templates").select("*, characters(name), prompt_tags(tags(name))");
  if (filters.category) query = query.eq("category", filters.category);
  if (filters.favorite) query = query.eq("is_favorite", true);
  if (filters.scope === "global") query = query.is("character_id", null);
  else if (filters.scope) query = query.eq("character_id", filters.scope);
  if (filters.q?.trim()) {
    // Double quotes let the value carry PostgREST's reserved characters.
    const value = `"%${escapeLike(filters.q.trim()).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}%"`;
    query = query.or(`name.ilike.${value},content.ilike.${value}`);
  }
  const rows = unwrap(await query.order("is_favorite", { ascending: false }).order("updated_at", { ascending: false }).limit(500));
  return rows
    .map(({ characters, prompt_tags, ...row }) => ({
      ...row,
      character_name: characters?.name ?? null,
      tags: prompt_tags.flatMap((t) => (t.tags ? [t.tags.name] : [])).sort(),
    }))
    .filter((row) => !filters.tag || row.tags.includes(filters.tag));
}

// Wardrobe -------------------------------------------------------------------------

export type WardrobeItem = Tables<"wardrobe_items"> & { character_name: string; images: LibraryImage[] };
export type Outfit = Tables<"outfits"> & { character_name: string; item_ids: string[] };

export async function getWardrobe(db: Db, characterId?: string): Promise<{ items: WardrobeItem[]; outfits: Outfit[] }> {
  let itemQuery = db.from("wardrobe_items").select("*, characters(name), wardrobe_item_images(asset_id)").order("name");
  let outfitQuery = db.from("outfits").select("*, characters(name), outfit_items(item_id, position)").order("name");
  if (characterId) {
    itemQuery = itemQuery.eq("character_id", characterId);
    outfitQuery = outfitQuery.eq("character_id", characterId);
  }
  const [items, outfits] = await Promise.all([itemQuery, outfitQuery]);
  const itemRows = unwrap(items);
  const images = await getImagesByIds(db, itemRows.flatMap((i) => i.wardrobe_item_images.map((x) => x.asset_id)));
  return {
    items: itemRows.map(({ characters, wardrobe_item_images, ...row }) => ({
      ...row,
      character_name: characters?.name ?? "",
      images: wardrobe_item_images.flatMap((x) => images.get(x.asset_id) ?? []),
    })),
    outfits: unwrap(outfits).map(({ characters, outfit_items, ...row }) => ({
      ...row,
      character_name: characters?.name ?? "",
      item_ids: outfit_items.sort((a, b) => a.position - b.position).map((x) => x.item_id),
    })),
  };
}

/** Prompt text for an outfit: its own description followed by each item's prompt. */
export async function listOutfitPrompts(db: Db) {
  const rows = unwrap(
    await db.from("outfits")
      .select("id,name,character_id,description,outfit_items(position,wardrobe_items(name,color,material,outfit_prompt))")
      .order("name"),
  );
  return rows.map((o) => ({
    id: o.id,
    name: o.name,
    character_id: o.character_id,
    prompt: [
      o.description,
      ...o.outfit_items.sort((a, b) => a.position - b.position).map(({ wardrobe_items: w }) =>
        w ? w.outfit_prompt || [w.color, w.material, w.name.toLowerCase()].filter(Boolean).join(" ") : null),
    ].filter(Boolean).join(", "),
  }));
}
export type OutfitPrompt = Awaited<ReturnType<typeof listOutfitPrompts>>[number];

// Collections ------------------------------------------------------------------------

export type CollectionSummary = Tables<"collections"> & { asset_count: number; previews: string[] };

export async function listCollections(db: Db): Promise<CollectionSummary[]> {
  const rows = unwrap(
    await db.from("collections")
      .select("*, total:collection_assets(count), recent:collection_assets(created_at, image_assets(thumbnail_path))")
      .order("created_at", { referencedTable: "recent", ascending: false })
      .limit(4, { referencedTable: "recent" })
      .order("updated_at", { ascending: false }),
  );
  const pathsOf = (r: (typeof rows)[number]) => r.recent.flatMap((a) => a.image_assets?.thumbnail_path ?? []);
  const urls = await signPaths(db, rows.flatMap(pathsOf));
  return rows.map((row) => {
    const { total, recent: _r, ...rest } = row;
    return { ...rest, asset_count: total[0]?.count ?? 0, previews: pathsOf(row).flatMap((p) => urls.get(p) ?? []) };
  });
}

export async function getCollection(db: Db, id: string) {
  const { data, error } = await db.from("collections").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export const listCollectionOptions = async (db: Db): Promise<{ id: string; name: string }[]> =>
  unwrap(await db.from("collections").select("id,name").order("name"));

// Dashboard -------------------------------------------------------------------------------

export async function getCounts(db: Db) {
  const count = { count: "exact", head: true } as const;
  const [characters, images, canonical, universes] = await Promise.all([
    db.from("characters").select("id", count),
    db.from("image_assets").select("id", count),
    db.from("image_assets").select("id", count).eq("approval_status", "canonical"),
    db.from("universes").select("id", count),
  ]);
  for (const r of [characters, images, canonical, universes]) if (r.error) throw r.error;
  return {
    characters: characters.count ?? 0,
    images: images.count ?? 0,
    canonical: canonical.count ?? 0,
    universes: universes.count ?? 0,
  };
}
