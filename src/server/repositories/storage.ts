import "server-only";
import { BUCKET } from "@/lib/images/validation";
import type { Db } from "@/lib/supabase/server";

const URL_TTL_SECONDS = 60 * 60;

/** Signed URLs for a set of private objects, keyed by path. */
export async function signPaths(db: Db, paths: (string | null | undefined)[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  if (!unique.length) return new Map();
  const { data, error } = await db.storage.from(BUCKET).createSignedUrls(unique, URL_TTL_SECONDS);
  if (error) throw error;
  return new Map(data.flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl] as const] : [])));
}

/** Rows are the source of truth, so a failed object removal is logged rather than surfaced. */
export async function removeObjects(db: Db, paths: string[]) {
  for (let i = 0; i < paths.length; i += 500) {
    const { error } = await db.storage.from(BUCKET).remove(paths.slice(i, i + 500));
    if (error) console.error("Could not remove stored files", error);
  }
}
