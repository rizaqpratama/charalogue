import type { Metadata } from "next";
import { PageHeader } from "@/components/common/layout";
import { PromptComposer } from "@/components/prompts/composer";
import { readParams, uuidOrUndefined, type SearchParams } from "@/lib/search-params";
import { requireSession } from "@/lib/supabase/server";
import { unwrap } from "@/server/action";
import { listOutfitPrompts, listPrompts, listTags } from "@/server/repositories/library";

export const metadata: Metadata = { title: "Prompt Composer" };

export default async function ComposerPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ db }, params] = await Promise.all([requireSession(), readParams(searchParams)]);
  const [characters, prompts, outfits, tags] = await Promise.all([
    db.from("characters")
      .select("id,name,alias,fictional_age,gender,nationality,occupation,height_cm,personality,base_identity_prompt,character_appearance(*)")
      .order("name"),
    listPrompts(db), listOutfitPrompts(db), listTags(db),
  ]);
  const options = unwrap(characters).map(({ character_appearance, ...c }) => ({
    ...c, appearance: Array.isArray(character_appearance) ? (character_appearance[0] ?? null) : character_appearance,
  }));
  const requested = uuidOrUndefined(params.character);
  return (
    <>
      <PageHeader title="Prompt Composer" description="Combine what stays fixed with what changes per image." />
      <PromptComposer characters={options} prompts={prompts} outfits={outfits} tags={tags} initialCharacterId={options.some((c) => c.id === requested) ? requested! : ""} />
    </>
  );
}
