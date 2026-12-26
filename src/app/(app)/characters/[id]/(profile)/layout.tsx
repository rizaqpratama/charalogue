import type { Metadata } from "next";
import { ProfileHeader } from "@/components/characters/profile-header";
import { ProfileTabs } from "@/components/characters/profile-tabs";
import { loadCharacter, type CharacterPageProps } from "@/server/load-character";

export async function generateMetadata({ params }: CharacterPageProps): Promise<Metadata> {
  const { character } = await loadCharacter((await params).id);
  return { title: character.name };
}

export default async function CharacterLayout({ params, children }: CharacterPageProps & { children: React.ReactNode }) {
  const { character, cover, portrait, universes, currentVersion } = await loadCharacter((await params).id);
  return (
    <>
      <ProfileHeader character={character} cover={cover} portrait={portrait} universes={universes} version={currentVersion} />
      <ProfileTabs id={character.id} />
      {children}
    </>
  );
}
