import { FolderIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CollectionDialog } from "@/components/collections/collection-actions";
import { AssetImage } from "@/components/common/asset-image";
import { EmptyState, PageHeader } from "@/components/common/layout";
import { requireSession } from "@/lib/supabase/server";
import { plural } from "@/lib/utils";
import { listCollections } from "@/server/repositories/library";

export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const { db } = await requireSession();
  const collections = await listCollections(db);
  return (
    <>
      <PageHeader title="Collections">{collections.length > 0 && <CollectionDialog />}</PageHeader>
      {collections.length === 0 ? (
        <EmptyState icon={FolderIcon} title="Group images your way" description="Gather images across characters for a chapter, a mood, or a client review."><CollectionDialog /></EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {collections.map((c) => (
            <li key={c.id} className="relative">
              <div className="bg-stage grid aspect-[3/2] grid-cols-4 gap-0.5 overflow-hidden rounded-lg">
                {c.previews.map((url, i) => <AssetImage key={i} src={url} alt="" className="size-full object-cover" style={{ gridColumn: c.previews.length === 1 ? "1 / -1" : undefined }} />)}
              </div>
              <h2 className="mt-2 truncate font-medium"><Link href={`/collections/${c.id}`} className="after:absolute after:inset-0">{c.name}</Link></h2>
              <p className="truncate text-sm text-muted-foreground">{plural(c.asset_count, "image")}{c.description && ` · ${c.description}`}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
