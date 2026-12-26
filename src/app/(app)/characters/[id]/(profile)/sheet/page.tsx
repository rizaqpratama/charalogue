import { SheetManager } from "@/components/characters/sheet-manager";
import { loadCharacter, type CharacterPageProps } from "@/server/load-character";
import { listSheets } from "@/server/repositories/characters";

export default async function CharacterSheetPage({ params }: CharacterPageProps) {
  const { db, character } = await loadCharacter((await params).id);
  return <SheetManager characterId={character.id} sheets={await listSheets(db, character.id)} />;
}
