import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { uuidOrUndefined } from "@/lib/search-params";
import { requireSession } from "@/lib/supabase/server";
import { getCharacter } from "./repositories/characters";

/** Shared by the profile layout and its tabs, so each request loads the character once. */
export const loadCharacter = cache(async (id: string) => {
  const { db } = await requireSession();
  const detail = uuidOrUndefined(id) ? await getCharacter(db, id) : null;
  if (!detail) notFound();
  return { db, ...detail };
});

export type CharacterPageProps = { params: Promise<{ id: string }> };
