import { PromptList } from "@/components/prompts/prompt-list";
import { PROMPT_CATEGORIES, type PromptCategory } from "@/lib/domain";
import { oneOf, readParams, type SearchParams } from "@/lib/search-params";
import { loadCharacter, type CharacterPageProps } from "@/server/load-character";
import { listPrompts, listTags } from "@/server/repositories/library";

export default async function CharacterPromptsPage({ params, searchParams }: CharacterPageProps & { searchParams: SearchParams }) {
  const [{ db, character }, query] = await Promise.all([params.then((p) => loadCharacter(p.id)), readParams(searchParams)]);
  const [prompts, tags] = await Promise.all([
    listPrompts(db, {
      scope: character.id, q: query.q, tag: query.tag, favorite: query.favorite === "1",
      category: oneOf(query.category, Object.keys(PROMPT_CATEGORIES) as PromptCategory[]),
    }),
    listTags(db),
  ]);
  return <PromptList prompts={prompts} tags={tags} characterId={character.id} characters={[{ value: character.id, label: character.name }]} />;
}
