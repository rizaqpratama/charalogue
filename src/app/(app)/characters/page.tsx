import { PlusIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CatalogueToolbar } from "@/components/characters/catalogue-toolbar";
import { CharacterCard, CharacterRow } from "@/components/characters/character-card";
import { EmptyState, PageHeader } from "@/components/common/layout";
import { Button } from "@/components/ui/button";
import { CHARACTER_STATUS, type CharacterStatus } from "@/lib/domain";
import { oneOf, readParams, uuidOrUndefined, type SearchParams } from "@/lib/search-params";
import { requireSession } from "@/lib/supabase/server";
import { plural } from "@/lib/utils";
import { listCharacters } from "@/server/repositories/characters";
import { listTags, listUniverseOptions } from "@/server/repositories/library";

export const metadata: Metadata = { title: "Characters" };

export default async function CharactersPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ db }, params] = await Promise.all([requireSession(), readParams(searchParams)]);
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const [{ items, total, pageCount }, universes, tags] = await Promise.all([
    listCharacters(db, {
      q: params.q,
      universe: uuidOrUndefined(params.universe),
      status: oneOf(params.status, Object.keys(CHARACTER_STATUS) as CharacterStatus[]),
      tag: params.tag,
      favorite: params.favorite === "1",
      sort: oneOf(params.sort, ["updated", "created", "name"]),
      page,
    }),
    listUniverseOptions(db), listTags(db),
  ]);
  const filtered = !!(params.q || params.universe || params.status || params.tag || params.favorite);
  const pageLink = (target: number) => {
    const next = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
    next.set("page", String(target));
    return `/characters?${next}`;
  };

  return (
    <>
      <PageHeader title="Characters" description={total ? plural(total, "character") : undefined}>
        <Button asChild><Link href="/characters/new"><PlusIcon /> New character</Link></Button>
      </PageHeader>
      <CatalogueToolbar universes={universes.map((u) => ({ value: u.id, label: u.name }))} tags={tags} />
      {items.length === 0 ? (
        filtered ? <EmptyState icon={UsersIcon} title="No matching characters" description="Try fewer filters or a different search." /> : (
          <EmptyState icon={UsersIcon} title="Create your first character" description="Start with a name. You can add appearance, references and prompts as the character takes shape.">
            <Button asChild><Link href="/characters/new"><PlusIcon /> New character</Link></Button>
          </EmptyState>
        )
      ) : params.view === "list" ? (
        <ul>{items.map((c) => <CharacterRow key={c.id} character={c} />)}</ul>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {items.map((c) => <CharacterCard key={c.id} character={c} />)}
        </div>
      )}
      {pageCount > 1 && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-3 text-sm">
          {page > 1 && <Button variant="outline" asChild><Link href={pageLink(page - 1)}>Previous</Link></Button>}
          <span className="text-muted-foreground">Page {page} of {pageCount}</span>
          {page < pageCount && <Button variant="outline" asChild><Link href={pageLink(page + 1)}>Next</Link></Button>}
        </nav>
      )}
    </>
  );
}
