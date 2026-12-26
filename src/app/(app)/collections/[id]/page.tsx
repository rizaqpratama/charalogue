import { UploadIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionActions } from "@/components/collections/collection-actions";
import { PageHeader } from "@/components/common/layout";
import { ImageGallery } from "@/components/images/gallery";
import { UploadDialog } from "@/components/images/upload-dialog";
import { Button } from "@/components/ui/button";
import { uuidOrUndefined } from "@/lib/search-params";
import { requireSession } from "@/lib/supabase/server";
import { getCollection } from "@/server/repositories/library";

export const metadata: Metadata = { title: "Collection" };

export default async function CollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireSession();
  const id = uuidOrUndefined((await params).id);
  const collection = id ? await getCollection(db, id) : null;
  if (!collection) notFound();
  return (
    <>
      <PageHeader title={collection.name} description={collection.description}>
        <CollectionActions collection={collection} />
        <UploadDialog collectionId={collection.id}><Button><UploadIcon /> Upload images</Button></UploadDialog>
      </PageHeader>
      <ImageGallery collectionId={collection.id} />
    </>
  );
}
