import { PlusIcon, UploadIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CharacterCard } from "@/components/characters/character-card";
import { EmptyState, PageHeader, Section } from "@/components/common/layout";
import { RecentImages } from "@/components/images/recent-images";
import { UploadDialog } from "@/components/images/upload-dialog";
import { Button } from "@/components/ui/button";
import { requireSession } from "@/lib/supabase/server";
import { listCharacters } from "@/server/repositories/characters";
import { listImages } from "@/server/repositories/images";
import { getCounts } from "@/server/repositories/library";

export const metadata: Metadata = { title: "Overview" };

const viewAll = "text-sm text-muted-foreground underline-offset-3 hover:text-foreground hover:underline";
const grid = "grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 xl:grid-cols-5";

export default async function OverviewPage() {
  const { db } = await requireSession();
  const [counts, recent, favorites, images] = await Promise.all([
    getCounts(db), listCharacters(db, { pageSize: 5 }), listCharacters(db, { favorite: true, pageSize: 5 }), listImages(db, {}, 0, 12),
  ]);
  const totals: [string, number, string][] = [
    ["Characters", counts.characters, "/characters"], ["Images", counts.images, "/library"],
    ["Canonical references", counts.canonical, "/library"], ["Universes", counts.universes, "/universes"],
  ];
  return (
    <>
      <PageHeader title="Overview">
        <UploadDialog><Button variant="outline"><UploadIcon /> Upload images</Button></UploadDialog>
        <Button asChild><Link href="/characters/new"><PlusIcon /> New character</Link></Button>
      </PageHeader>
      <ul className="mb-8 flex flex-wrap gap-x-8 gap-y-2 border-y py-3">
        {totals.map(([label, value, href]) => (
          <li key={label}><Link href={href} className="flex items-baseline gap-2 text-sm text-muted-foreground hover:text-foreground"><span className="font-mono text-base text-foreground tabular-nums">{value.toLocaleString("en")}</span> {label}</Link></li>
        ))}
      </ul>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10">
        <Section title="Recently updated" action={recent.total > 0 && <Link href="/characters" className={viewAll}>All characters</Link>}>
          {recent.items.length ? <div className={grid}>{recent.items.map((c) => <CharacterCard key={c.id} character={c} />)}</div> : (
            <EmptyState icon={UsersIcon} title="Create your first character" description="Give them a name, add reference images, then lock the identity so every new image stays true to it.">
              <Button asChild><Link href="/characters/new"><PlusIcon /> New character</Link></Button>
            </EmptyState>
          )}
        </Section>
        {images.items.length > 0 && (
          <Section title="Recently uploaded" action={<Link href="/library" className={viewAll}>Image library</Link>}><RecentImages images={images.items} /></Section>
        )}
        {favorites.items.length > 0 && (
          <Section title="Favorites" action={<Link href="/characters?favorite=1" className={viewAll}>All favorites</Link>}>
            <div className={grid}>{favorites.items.map((c) => <CharacterCard key={c.id} character={c} />)}</div>
          </Section>
        )}
      </div>
    </>
  );
}
