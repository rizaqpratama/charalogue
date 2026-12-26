import { UploadIcon } from "lucide-react";
import { Section } from "@/components/common/layout";
import { ImageGallery } from "@/components/images/gallery";
import { UploadDialog } from "@/components/images/upload-dialog";
import { Button } from "@/components/ui/button";
import { loadCharacter, type CharacterPageProps } from "@/server/load-character";

export default async function CharacterGalleryPage({ params }: CharacterPageProps) {
  const { character } = await loadCharacter((await params).id);
  return (
    <Section title="Gallery" action={<UploadDialog characterId={character.id}><Button><UploadIcon /> Upload images</Button></UploadDialog>}>
      <ImageGallery characterId={character.id} />
    </Section>
  );
}
