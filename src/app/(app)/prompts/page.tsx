import type { Metadata } from "next";
import { PageHeader } from "@/components/common/layout";
import { PromptList } from "@/components/prompts/prompt-list";
import { PROMPT_CATEGORIES, type PromptCategory } from "@/lib/domain";
import { oneOf, readParams, uuidOrUndefined, type SearchParams } from "@/lib/search-params";
import { requireSession } from "@/lib/supabase/server";
import { listCharacterOptions } from "@/server/repositories/characters";
import { listPrompts, listTags } from "@/server/repositories/library";

export const metadata: Metadata = { title: "Prompt Library" };

export default async function PromptsPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ db }, params] = await Promise.all([requireSession(), readParams(searchParams)]);
  const [prompts, characters, tags] = await Promise.all([
    listPrompts(db, {
      q: params.q, category: oneOf(params.category, Object.keys(PROMPT_CATEGORIES) as PromptCategory[]),
      scope: params.scope === "global" ? "global" : uuidOrUndefined(params.scope), tag: params.tag, favorite: params.favorite === "1",
    }),
    listCharacterOptions(db), listTags(db),
  ]);
  return (
    <>
      <PageHeader title="Prompt Library" />
      <PromptList prompts={prompts} tags={tags} characters={characters.map((c) => ({ value: c.id, label: c.name }))} />
    </>
  );
}
