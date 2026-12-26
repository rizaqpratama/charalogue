import type { Metadata } from "next";
import { PageHeader } from "@/components/common/layout";
import { WardrobeManager } from "@/components/wardrobe/wardrobe-manager";
import { readParams, uuidOrUndefined, type SearchParams } from "@/lib/search-params";
import { requireSession } from "@/lib/supabase/server";
import { listCharacterOptions } from "@/server/repositories/characters";
import { getWardrobe } from "@/server/repositories/library";

export const metadata: Metadata = { title: "Wardrobe" };

export default async function WardrobePage({ searchParams }: { searchParams: SearchParams }) {
  const [{ db }, params] = await Promise.all([requireSession(), readParams(searchParams)]);
  const characterId = uuidOrUndefined(params.character);
  const [{ items, outfits }, characters] = await Promise.all([getWardrobe(db, characterId), listCharacterOptions(db)]);
  return (
    <>
      <PageHeader title="Wardrobe" />
      <WardrobeManager items={items} outfits={outfits} characterId={characterId ?? ""} characters={characters.map((c) => ({ value: c.id, label: c.name }))} />
    </>
  );
}
