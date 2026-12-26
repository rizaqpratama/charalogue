import "server-only";
import type { ImageFilters, ImagePage, ImageRow, LibraryImage } from "@/lib/images/types";
import type { Db } from "@/lib/supabase/server";
import { escapeLike } from "@/lib/utils";
import { unwrap } from "@/server/action";
import { signPaths } from "./storage";

export const PAGE_SIZE = 40;

async function toLibraryImages(db: Db, rows: ImageRow[]): Promise<LibraryImage[]> {
  const urls = await signPaths(db, rows.flatMap((r) => [r.thumbnail_path, r.storage_path]));
  return rows.map(({ storage_path, thumbnail_path, search_text: _s, user_id: _u, ...row }) => ({
    ...row,
    thumb_url: urls.get(thumbnail_path) ?? "",
    full_url: urls.get(storage_path) ?? "",
  }));
}

export async function listImages(db: Db, filters: ImageFilters, offset = 0, limit = PAGE_SIZE): Promise<ImagePage> {
  let query = db.from("image_library").select("*", { count: "exact" });
  if (filters.ids) query = query.in("id", filters.ids);
  if (filters.character) query = query.eq("character_id", filters.character);
  if (filters.collection) query = query.contains("collection_ids", [filters.collection]);
  if (filters.status) query = query.eq("approval_status", filters.status);
  if (filters.tag) query = query.contains("tag_names", [filters.tag]);
  if (filters.favorite) query = query.eq("is_favorite", true);
  for (const word of (filters.q ?? "").split(/\s+/).filter(Boolean).slice(0, 8)) {
    query = query.ilike("search_text", `%${escapeLike(word)}%`);
  }
  query =
    filters.sort === "title" ? query.order("title", { nullsFirst: false })
    : query.order("created_at", { ascending: filters.sort === "oldest" });

  const result = await query.order("id").range(offset, offset + limit - 1);
  const items = await toLibraryImages(db, unwrap(result) as unknown as ImageRow[]);
  const total = result.count ?? 0;
  return { items, total, next: offset + items.length < total && items.length ? offset + items.length : null };
}

export async function getImagesByIds(db: Db, imageIds: (string | null | undefined)[]): Promise<Map<string, LibraryImage>> {
  const wanted = [...new Set(imageIds.filter((x): x is string => !!x))];
  const found = new Map<string, LibraryImage>();
  for (let i = 0; i < wanted.length; i += 100) {
    const { items } = await listImages(db, { ids: wanted.slice(i, i + 100) }, 0, 100);
    items.forEach((image) => found.set(image.id, image));
  }
  return found;
}
