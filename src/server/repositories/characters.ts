import "server-only";
import type { Appearance, Character, CharacterStatus, IdentityVersion, SheetSlot } from "@/lib/domain";
import type { LibraryImage } from "@/lib/images/types";
import type { Db } from "@/lib/supabase/server";
import { escapeLike } from "@/lib/utils";
import { unwrap } from "@/server/action";
import { getImagesByIds } from "./images";
import { signPaths } from "./storage";

export type CatalogueCharacter = {
  id: string;
  name: string;
  alias: string | null;
  short_description: string | null;
  status: CharacterStatus;
  is_favorite: boolean;
  is_locked: boolean;
  identity_version_number: number | null;
  image_count: number;
  universe_names: string[];
  tag_names: string[];
  created_at: string;
  updated_at: string;
  cover_url: string | null;
};

export type CatalogueFilters = {
  q?: string;
  universe?: string;
  status?: CharacterStatus;
  tag?: string;
  favorite?: boolean;
  sort?: "updated" | "created" | "name";
  page?: number;
  pageSize?: number;
};

export async function listCharacters(db: Db, filters: CatalogueFilters = {}) {
  const pageSize = filters.pageSize ?? 48;
  const page = Math.max(1, filters.page ?? 1);
  let query = db
    .from("character_catalogue")
    .select("id,name,alias,short_description,status,is_favorite,is_locked,identity_version_number,image_count,universe_names,tag_names,created_at,updated_at,cover_path", { count: "exact" });
  // Archived characters stay out of the way unless asked for.
  query = filters.status ? query.eq("status", filters.status) : query.neq("status", "archived");
  if (filters.universe) query = query.contains("universe_ids", [filters.universe]);
  if (filters.tag) query = query.contains("tag_names", [filters.tag]);
  if (filters.favorite) query = query.eq("is_favorite", true);
  for (const word of (filters.q ?? "").split(/\s+/).filter(Boolean).slice(0, 8)) {
    query = query.ilike("search_text", `%${escapeLike(word)}%`);
  }
  query =
    filters.sort === "name" ? query.order("name")
    : query.order(filters.sort === "created" ? "created_at" : "updated_at", { ascending: false });

  const result = await query.order("id").range((page - 1) * pageSize, page * pageSize - 1);
  const rows = unwrap(result) as unknown as (Omit<CatalogueCharacter, "cover_url"> & { cover_path: string | null })[];
  const urls = await signPaths(db, rows.map((r) => r.cover_path));
  return {
    items: rows.map(({ cover_path, ...row }): CatalogueCharacter => ({
      ...row,
      cover_url: (cover_path && urls.get(cover_path)) || null,
    })),
    total: result.count ?? 0,
    pageCount: Math.max(1, Math.ceil((result.count ?? 0) / pageSize)),
  };
}

export type CharacterOption = { id: string; name: string };
export const listCharacterOptions = async (db: Db): Promise<CharacterOption[]> =>
  unwrap(await db.from("characters").select("id,name").order("name"));

export type CharacterDetail = {
  character: Character;
  appearance: Appearance;
  tags: string[];
  universes: { id: string; name: string }[];
  cover: LibraryImage | null;
  portrait: LibraryImage | null;
  currentVersion: number | null;
};

export async function getCharacter(db: Db, id: string): Promise<CharacterDetail | null> {
  const [character, appearance, tags, universes] = await Promise.all([
    db.from("characters").select("*").eq("id", id).maybeSingle(),
    db.from("character_appearance").select("*").eq("character_id", id).maybeSingle(),
    db.from("character_tags").select("tags(name)").eq("character_id", id),
    db.from("universe_characters").select("universes(id,name)").eq("character_id", id),
  ]);
  if (character.error) throw character.error;
  if (!character.data || !appearance.data) return null;
  const c = character.data;
  const [images, version] = await Promise.all([
    getImagesByIds(db, [c.cover_asset_id, c.portrait_asset_id]),
    c.current_identity_version_id
      ? db.from("character_identity_versions").select("version_number").eq("id", c.current_identity_version_id).single()
      : null,
  ]);
  return {
    character: c,
    appearance: appearance.data,
    tags: unwrap(tags).flatMap((t) => (t.tags ? [t.tags.name] : [])).sort(),
    universes: unwrap(universes).flatMap((u) => (u.universes ? [u.universes] : [])),
    cover: images.get(c.cover_asset_id ?? "") ?? null,
    portrait: images.get(c.portrait_asset_id ?? "") ?? null,
    currentVersion: version?.data?.version_number ?? null,
  };
}

export type IdentityVersionDetail = IdentityVersion & { images: LibraryImage[] };

export async function listIdentityVersions(db: Db, characterId: string): Promise<IdentityVersionDetail[]> {
  const rows = unwrap(
    await db.from("character_identity_versions").select("*, identity_version_assets(asset_id, position)")
      .eq("character_id", characterId).order("version_number", { ascending: false }),
  );
  const images = await getImagesByIds(db, rows.flatMap((r) => r.identity_version_assets.map((a) => a.asset_id)));
  return rows.map(({ identity_version_assets, ...row }) => ({
    ...row,
    images: identity_version_assets
      .sort((a, b) => a.position - b.position)
      .flatMap((a) => images.get(a.asset_id) ?? []),
  }));
}

export const listIdentityVersionOptions = async (db: Db, characterId: string) =>
  unwrap(
    await db.from("character_identity_versions").select("id,version_number")
      .eq("character_id", characterId).order("version_number", { ascending: false }),
  );

export type SheetDetail = {
  id: string;
  name: string;
  version_number: number;
  is_active: boolean;
  created_at: string;
  full_sheet: LibraryImage | null;
  slots: Partial<Record<SheetSlot, LibraryImage>>;
};

export async function listSheets(db: Db, characterId: string): Promise<SheetDetail[]> {
  const rows = unwrap(
    await db.from("character_sheets").select("*, character_sheet_slots(slot, asset_id)")
      .eq("character_id", characterId).order("version_number", { ascending: false }),
  );
  const images = await getImagesByIds(
    db, rows.flatMap((r) => [r.full_sheet_asset_id, ...r.character_sheet_slots.map((s) => s.asset_id)]),
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    version_number: r.version_number,
    is_active: r.is_active,
    created_at: r.created_at,
    full_sheet: images.get(r.full_sheet_asset_id ?? "") ?? null,
    slots: Object.fromEntries(
      r.character_sheet_slots.flatMap((s) => {
        const image = images.get(s.asset_id);
        return image ? [[s.slot, image]] : [];
      }),
    ),
  }));
}
