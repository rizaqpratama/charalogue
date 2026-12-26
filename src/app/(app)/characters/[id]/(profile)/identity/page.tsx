import { IdentityManager } from "@/components/characters/identity-manager";
import { loadCharacter, type CharacterPageProps } from "@/server/load-character";
import { listIdentityVersions } from "@/server/repositories/characters";

export default async function IdentityPage({ params }: CharacterPageProps) {
  const { db, character } = await loadCharacter((await params).id);
  return <IdentityManager character={character} versions={await listIdentityVersions(db, character.id)} />;
}
