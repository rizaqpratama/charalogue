import { KeyRoundIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/common/layout";
import { Studio } from "@/components/studio/studio";
import { Button } from "@/components/ui/button";
import { readParams, uuidOrUndefined, type SearchParams } from "@/lib/search-params";
import { requireSession } from "@/lib/supabase/server";
import { dailyLimit, listProviderOptions } from "@/server/generation/config";
import { listStudioCharacters } from "@/server/repositories/generation";

export const metadata: Metadata = { title: "Generation Studio" };
/** Generation continues after the response, within this many seconds. */
export const maxDuration = 300;

export default async function StudioPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ db }, params] = await Promise.all([requireSession(), readParams(searchParams)]);
  const characters = await listStudioCharacters(db);
  const providers = listProviderOptions();
  const limit = dailyLimit();
  const requested = uuidOrUndefined(params.character);
  const selected = characters.find((c) => c.id === requested)?.id ?? "";
  return (
    <>
      <PageHeader title="Generation Studio" description="Create images that match a character's references. Every result starts as unreviewed." />
      {!providers.length || !limit ? (
        <EmptyState icon={KeyRoundIcon} title="Image generation isn't set up"
          description={providers.length ? "It's turned off on this server because GENERATION_DAILY_LIMIT is 0." : "Add GEMINI_API_KEY or OPENAI_API_KEY to the server's environment, then restart it."} />
      ) : !characters.length ? (
        <EmptyState icon={UsersIcon} title="Create a character first" description="Generated images belong to a character and use its references."><Button asChild><Link href="/characters/new">New character</Link></Button></EmptyState>
      ) : (
        <Studio key={`${selected}:${params.draft ?? ""}`} characters={characters} providers={providers} limit={limit} initialCharacterId={selected} useDraft={params.draft === "1"} />
      )}
    </>
  );
}
