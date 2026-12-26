import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { env } from "@/lib/env";
import type { Database } from "./database.types";

export type Db = SupabaseClient<Database>;

export const createClient = cache(async (): Promise<Db> => {
  const store = await cookies();
  return createServerClient<Database>(env.supabaseUrl, env.supabaseKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(items) {
        try {
          items.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Components cannot write cookies. The proxy refreshes the session instead.
        }
      },
    },
  });
});

export type SessionUser = { id: string; email: string };

/** Verified user for this request, or null. Deduplicated per request. */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  return data ? { id: data.claims.sub, email: String(data.claims.email ?? "") } : null;
});

/** For pages: the database client plus a guaranteed user. */
export async function requireSession(): Promise<{ db: Db; user: SessionUser }> {
  const user = await getUser();
  if (!user) redirect("/login");
  return { db: await createClient(), user };
}
