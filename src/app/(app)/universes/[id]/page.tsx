import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Section } from "@/components/common/layout";
import { Relationships } from "@/components/universes/relationships";
import { Locations, Members, Timeline, UniverseHeader } from "@/components/universes/universe-sections";
import { uuidOrUndefined } from "@/lib/search-params";
import { requireSession } from "@/lib/supabase/server";
import { listCharacterOptions } from "@/server/repositories/characters";
import { getUniverse } from "@/server/repositories/library";

export const metadata: Metadata = { title: "Universe" };

export default async function UniversePage({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireSession();
  const id = uuidOrUndefined((await params).id);
  const [detail, characters] = await Promise.all([id ? getUniverse(db, id) : null, listCharacterOptions(db)]);
  if (!detail) notFound();
  const { universe, cover, members, locations, events, relationships } = detail;
  return (
    <>
      <UniverseHeader universe={universe} cover={cover} />
      <div className="grid gap-12">
        <Members universeId={universe.id} members={members} characters={characters} />
        <Relationships members={members} relationships={relationships} />
        <div className="grid gap-12 lg:grid-cols-2">
          <Locations universeId={universe.id} locations={locations} />
          <Timeline universeId={universe.id} events={events} />
        </div>
        {universe.worldbuilding_notes && <Section title="Worldbuilding notes"><p className="max-w-prose leading-relaxed whitespace-pre-wrap text-muted-foreground">{universe.worldbuilding_notes}</p></Section>}
      </div>
    </>
  );
}
