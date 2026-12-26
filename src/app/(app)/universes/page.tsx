import { GlobeIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AssetImage } from "@/components/common/asset-image";
import { EmptyState, PageHeader } from "@/components/common/layout";
import { UniverseDialog } from "@/components/universes/universe-dialog";
import { requireSession } from "@/lib/supabase/server";
import { plural } from "@/lib/utils";
import { listUniverses } from "@/server/repositories/library";

export const metadata: Metadata = { title: "Universes" };

export default async function UniversesPage() {
  const { db } = await requireSession();
  const universes = await listUniverses(db);
  return (
    <>
      <PageHeader title="Universes">{universes.length > 0 && <UniverseDialog />}</PageHeader>
      {universes.length === 0 ? (
        <EmptyState icon={GlobeIcon} title="Build a world" description="Give your characters a shared setting, with places, events and relationships."><UniverseDialog /></EmptyState>
      ) : (
        <ul className="grid gap-x-4 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
          {universes.map((u) => (
            <li key={u.id} className="relative">
              <AssetImage src={u.cover_url} alt="" className="aspect-video w-full rounded-lg object-cover" />
              <h2 className="mt-2 truncate font-medium"><Link href={`/universes/${u.id}`} className="after:absolute after:inset-0">{u.name}</Link></h2>
              <p className="truncate text-sm text-muted-foreground">{[u.genre, plural(u.character_count, "character")].filter(Boolean).join(" · ")}</p>
              {u.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{u.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
