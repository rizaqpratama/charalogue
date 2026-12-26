"use client";

import { ImagesIcon, Loader2Icon, SparklesIcon } from "lucide-react";
import { useState } from "react";
import { AssetImage } from "@/components/common/asset-image";
import { ApprovalBadge } from "@/components/common/badges";
import { FilterSelect } from "@/components/common/controls";
import { EmptyState } from "@/components/common/layout";
import { ImageListInput } from "@/components/images/asset-picker";
import { Lightbox } from "@/components/images/lightbox";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useGenerations } from "@/hooks/use-generations";
import { labelOptions } from "@/lib/domain";
import {
  ASPECT_RATIOS, MAX_IMAGES_PER_REQUEST, MAX_REFERENCES, QUALITIES,
  type AspectRatio, type ProviderId, type ProviderOption, type Quality,
} from "@/lib/generation";
import { getStudioDraft } from "@/lib/generation/draft";
import { generationSchema } from "@/lib/schemas";
import { formatDate, plural } from "@/lib/utils";
import { startGeneration } from "@/server/actions/generation";
import type { GenerationJob, StudioCharacter } from "@/server/repositories/generation";

/** A few strong references hold a likeness better, and cost less, than sending everything. */
const DEFAULT_REFERENCES = 4;
const defaultReferences = (c: StudioCharacter | undefined) => c?.referenceIds.slice(0, DEFAULT_REFERENCES) ?? [];

export function Studio({ characters, providers, limit, initialCharacterId, useDraft }: {
  characters: StudioCharacter[]; providers: ProviderOption[]; limit: number; initialCharacterId: string; useDraft: boolean;
}) {
  const [draft] = useState(() => (useDraft ? getStudioDraft() : null));
  const [characterId, setCharacterId] = useState(initialCharacterId);
  const character = characters.find((c) => c.id === characterId);
  const [prompt, setPrompt] = useState(draft?.prompt ?? character?.basePrompt ?? "");
  const [negativePrompt, setNegativePrompt] = useState(draft?.negativePrompt ?? "");
  const [referenceIds, setReferenceIds] = useState(() => defaultReferences(character));
  const [providerId, setProviderId] = useState<ProviderId>(providers[0].id);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("3:4");
  const [quality, setQuality] = useState<Quality>("standard");
  const [count, setCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useAction();
  const history = useGenerations();

  const provider = providers.find((p) => p.id === providerId) ?? providers[0];
  const left = history.data ? Math.max(limit - history.data.used, 0) : null;

  const chooseCharacter = (id: string) => {
    const next = characters.find((c) => c.id === id);
    // Replace the prompt only if it is still the previous character's own.
    if (!prompt.trim() || prompt === character?.basePrompt) setPrompt(next?.basePrompt ?? "");
    setCharacterId(id);
    setReferenceIds(defaultReferences(next));
  };
  const generate = () => {
    const input = { characterId, provider: provider.id, prompt, negativePrompt, referenceIds, aspectRatio, quality, count };
    const parsed = generationSchema.safeParse(input);
    setError(parsed.success ? null : (parsed.error.issues[0]?.message ?? "Check the form and try again."));
    if (parsed.success) run(() => startGeneration(input), { onError: setError });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
      <form className="grid min-w-0 content-start gap-5" onSubmit={(e) => { e.preventDefault(); generate(); }}>
        <div className="grid gap-1.5"><span className="text-sm font-medium">Character</span>
          <FilterSelect label="Character" value={characterId} className="w-full max-w-none" onChange={chooseCharacter} options={characters.map((c) => ({ value: c.id, label: c.name }))} /></div>

        <div role="group" aria-label="References" className="grid gap-1.5">
          <span className="text-sm font-medium">References</span>
          <p className="text-sm text-muted-foreground">
            {!character ? "Choose a character to load its references."
              : !character.referenceIds.length ? `${character.name} has no canonical references yet, so the likeness will come from the prompt alone.`
              : character.version ? `From locked identity v${character.version}. Add outfits or poses if you need them.`
              : "From canonical references. Lock the identity to keep this set fixed."}
          </p>
          <ImageListInput value={referenceIds} onChange={(ids) => setReferenceIds(ids.slice(0, MAX_REFERENCES))} title="Add references" characterId={characterId || undefined} />
        </div>

        <div className="grid gap-1.5"><Label htmlFor="studio-prompt">Prompt</Label>
          <Textarea id="studio-prompt" rows={7} value={prompt} maxLength={20000} placeholder="Who, wearing what, doing what, where" onChange={(e) => setPrompt(e.target.value)} className="max-h-[40dvh] font-mono text-xs leading-relaxed" /></div>
        <div className="grid gap-1.5"><Label htmlFor="studio-negative">Avoid</Label>
          <Textarea id="studio-negative" rows={2} value={negativePrompt} maxLength={5000} placeholder="Extra fingers, watermark, text" onChange={(e) => setNegativePrompt(e.target.value)} className="min-h-14 font-mono text-xs leading-relaxed" /></div>

        <div className="grid grid-cols-2 gap-3">
          <Choice label="Provider" value={provider.id} onChange={(v) => setProviderId(v as ProviderId)} options={providers.map((p) => ({ value: p.id, label: p.label }))} />
          <Choice label="Shape" value={aspectRatio} onChange={(v) => setAspectRatio(v as AspectRatio)} options={labelOptions(ASPECT_RATIOS)} />
          <Choice label="Quality" value={quality} onChange={(v) => setQuality(v as Quality)} options={labelOptions(QUALITIES)} />
          <Choice label="Images" value={String(count)} onChange={(v) => setCount(Number(v))}
            options={Array.from({ length: MAX_IMAGES_PER_REQUEST }, (_, i) => ({ value: String(i + 1), label: plural(i + 1, "image") }))} />
        </div>

        <div className="grid gap-2">
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={pending || left === 0}>
            {pending ? <Loader2Icon className="animate-spin" /> : <SparklesIcon />} {pending ? "Starting…" : `Generate ${plural(count, "image")}`}
          </Button>
          <p className="text-xs text-muted-foreground">
            {left !== null && <span data-testid="allowance">{left} of {limit} images left in 24 hours. </span>}
            Your prompt and references are sent to {provider.label} ({provider.model}).
          </p>
        </div>
      </form>

      <section aria-label="Results" className="min-w-0"><Results history={history} providers={providers} /></section>
    </div>
  );
}

function Choice({ label, ...props }: { label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[] }) {
  return <div className="grid min-w-0 gap-1.5"><span className="text-sm font-medium">{label}</span><FilterSelect label={label} className="w-full max-w-none" {...props} /></div>;
}

function Results({ history, providers }: { history: ReturnType<typeof useGenerations>; providers: ProviderOption[] }) {
  const [current, setCurrent] = useState<string | null>(null);
  if (history.isPending) return <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[3/4]" />)}</div>;
  if (!history.data) return <EmptyState icon={ImagesIcon} title="Your generations didn't load" description={history.error.message}><Button variant="outline" onClick={() => history.refetch()}>Try again</Button></EmptyState>;
  const { jobs } = history.data;
  if (!jobs.length) return <EmptyState icon={SparklesIcon} title="Nothing generated yet" description="Results appear here and in the character's gallery. They start as unreviewed, so you decide what becomes canonical." />;
  return (
    <>
      <ol className="grid grid-cols-[minmax(0,1fr)] gap-8">
        {jobs.map((job) => <JobRow key={job.id} job={job} provider={providers.find((p) => p.id === job.provider)?.label ?? job.provider} onOpen={setCurrent} />)}
      </ol>
      <Lightbox images={jobs.flatMap((j) => j.images)} currentId={current} onChange={setCurrent} />
    </>
  );
}

function JobRow({ job, provider, onOpen }: { job: GenerationJob; provider: string; onOpen: (id: string) => void }) {
  const running = job.status === "running";
  return (
    <li>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h2 className="text-sm font-semibold">{job.character_name ?? "Deleted character"}</h2>
        <span className="text-xs text-muted-foreground">{provider} · {formatDate(job.created_at)}</span>
        {running && <span role="status" className="text-xs text-muted-foreground">Generating. You can leave this page.</span>}
      </div>
      <p className="mb-3 line-clamp-2 max-w-prose text-sm text-muted-foreground">{job.prompt}</p>
      {job.error && <p className="mb-3 text-sm text-destructive">{job.error}</p>}
      {(running || job.images.length > 0) && (
        <ul className="grid grid-cols-2 items-start gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {running && Array.from({ length: job.image_count }, (_, i) => <li key={i}><Skeleton className="w-full" style={{ aspectRatio: job.aspect_ratio.replace(":", " / ") }} /></li>)}
          {job.images.map((image) => (
            <li key={image.id}>
              <button type="button" onClick={() => onOpen(image.id)} aria-label={`Open ${image.title || image.file_name}`} className="relative block w-full overflow-hidden rounded-md">
                <AssetImage src={image.thumb_url} alt="" width={image.width} height={image.height} className="h-auto w-full" />
                <ApprovalBadge status={image.approval_status} className="absolute bottom-2 left-2" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {job.status === "succeeded" && !job.images.length && <p className="text-sm text-muted-foreground">These images were deleted.</p>}
    </li>
  );
}
