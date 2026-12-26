import { LockKeyholeIcon } from "lucide-react";
import Link from "next/link";
import { AppearanceForm } from "@/components/characters/appearance-form";
import { loadCharacter, type CharacterPageProps } from "@/server/load-character";

export default async function AppearancePage({ params }: CharacterPageProps) {
  const { character, appearance, currentVersion } = await loadCharacter((await params).id);
  const locked = !!character.current_identity_version_id;
  return (
    <>
      <p className="mb-6 flex max-w-prose items-start gap-2 text-sm text-muted-foreground">
        {locked ? (
          <><LockKeyholeIcon className="mt-0.5 size-4 shrink-0 text-identity" aria-hidden /><span>Locked to identity version {currentVersion}. To change these details, <Link href={`/characters/${character.id}/identity`} className="text-foreground underline underline-offset-3">start a new revision</Link>.</span></>
        ) : "Describe only what must stay the same in every image. These details feed the {{character.appearance}} variable and are saved with each identity version."}
      </p>
      <AppearanceForm key={`${appearance.updated_at}-${locked}`} appearance={appearance} locked={locked} />
    </>
  );
}
