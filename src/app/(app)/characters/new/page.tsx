import type { Metadata } from "next";
import { CharacterForm } from "@/components/characters/character-form";
import { PageHeader } from "@/components/common/layout";
import { readParams, uuidOrUndefined, type SearchParams } from "@/lib/search-params";
import { requireSession } from "@/lib/supabase/server";
import { listTags, listUniverseOptions } from "@/server/repositories/library";

export const metadata: Metadata = { title: "New character" };

export default async function NewCharacterPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ db }, params] = await Promise.all([requireSession(), readParams(searchParams)]);
  const [universes, tags] = await Promise.all([listUniverseOptions(db), listTags(db)]);
  const preset = uuidOrUndefined(params.universe);
  return (
    <>
      <PageHeader title="New character" description="Only a name is required. Everything else can wait." />
      <CharacterForm tags={[]} tagSuggestions={tags} universeIds={universes.some((u) => u.id === preset) ? [preset!] : []}
        universes={universes.map((u) => ({ value: u.id, label: u.name }))} />
    </>
  );
}
