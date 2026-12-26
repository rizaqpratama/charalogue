import type { Metadata } from "next";
import { CharacterForm } from "@/components/characters/character-form";
import { PageHeader } from "@/components/common/layout";
import { loadCharacter, type CharacterPageProps } from "@/server/load-character";
import { listTags, listUniverseOptions } from "@/server/repositories/library";

export const metadata: Metadata = { title: "Edit profile" };

export default async function EditCharacterPage({ params }: CharacterPageProps) {
  const { db, character, tags, universes } = await loadCharacter((await params).id);
  const [options, suggestions] = await Promise.all([listUniverseOptions(db), listTags(db)]);
  return (
    <>
      <PageHeader title={`Edit ${character.name}`} />
      <CharacterForm character={character} tags={tags} universeIds={universes.map((u) => u.id)} tagSuggestions={suggestions}
        universes={options.map((u) => ({ value: u.id, label: u.name }))} />
    </>
  );
}
