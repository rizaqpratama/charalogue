"use client";

import { CheckIcon, LockKeyholeIcon, LockKeyholeOpenIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AssetImage } from "@/components/common/asset-image";
import { LockBadge } from "@/components/common/badges";
import { useConfirm } from "@/components/common/confirm";
import { SchemaForm, TextareaField } from "@/components/common/form";
import { Section } from "@/components/common/layout";
import { ComparePanes } from "@/components/images/compare-dialog";
import { Lightbox } from "@/components/images/lightbox";
import { StatusMenu } from "@/components/images/status-menu";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useImages } from "@/hooks/use-images";
import { APPEARANCE_FIELDS, imageTitle, toAttributes, type ApprovalStatus, type Character } from "@/lib/domain";
import type { LibraryImage } from "@/lib/images/types";
import { identityPromptSchema } from "@/lib/schemas";
import { cn, formatDate, plural } from "@/lib/utils";
import { lockIdentity, saveIdentityPrompt, saveRevisionNotes, startIdentityRevision } from "@/server/actions/characters";
import type { IdentityVersionDetail } from "@/server/repositories/characters";

const BUCKETS: { status: ApprovalStatus; title: string; empty: string }[] = [
  { status: "canonical", title: "Canonical references", empty: "Promote an approved image to make it a canonical reference." },
  { status: "approved", title: "Approved", empty: "Images you approve appear here." },
  { status: "unreviewed", title: "Unreviewed", empty: "Nothing waiting for review." },
  { status: "rejected", title: "Rejected", empty: "No rejected images." },
];

export function IdentityManager({ character, versions }: { character: Character; versions: IdentityVersionDetail[] }) {
  const canonical = useImages({ character: character.id, status: "canonical" });
  const locked = !!character.current_identity_version_id;
  const current = versions.find((v) => v.id === character.current_identity_version_id);
  const { run, pending } = useAction();
  const confirm = useConfirm();

  const revise = async () => {
    const ok = await confirm({
      title: "Start a new revision?", action: "Start revision", destructive: false,
      description: `Appearance and the base prompt become editable again. Version ${current?.version_number} is kept exactly as it is.`,
    });
    if (ok) run(() => startIdentityRevision(character.id), { success: "Identity open for editing" });
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10">
      <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border p-4", locked && "border-identity/50")}>
        {locked ? <LockKeyholeIcon className="size-5 text-identity" aria-hidden /> : <LockKeyholeOpenIcon className="size-5 text-muted-foreground" aria-hidden />}
        <div className="min-w-0 flex-1 basis-60">
          <p className="font-medium">{locked ? `Locked to version ${current?.version_number}` : versions.length ? "Revision in progress" : "Identity not locked"}</p>
          <p className="text-sm text-muted-foreground">
            {locked ? "Use this version's references and prompt for every new image."
              : "Locking saves a permanent snapshot of the canonical references, appearance and base prompt."}
          </p>
        </div>
        {locked ? <Button variant="outline" disabled={pending} onClick={() => void revise()}>Start new revision</Button>
          : <LockDialog character={character} canonical={canonical.images} nextVersion={(versions[0]?.version_number ?? 0) + 1} />}
      </div>

      <Section title="Base identity prompt" description="The core description every prompt starts from, available as {{character.identity_prompt}}.">
        <SchemaForm key={`${character.base_identity_prompt}-${locked}`} schema={identityPromptSchema} defaultValues={{ base_identity_prompt: character.base_identity_prompt }}
          submitLabel="Save prompt" success="Base prompt saved" requireChanges disabled={locked} className="max-w-3xl"
          action={(form) => saveIdentityPrompt(character.id, form)}>
          <TextareaField name="base_identity_prompt" label="Prompt" rows={5} inputClassName="font-mono text-xs leading-relaxed" />
        </SchemaForm>
      </Section>

      <ReviewBoard characterId={character.id} />
      <ConsistencyCheck characterId={character.id} canonical={canonical.images} />
      <VersionHistory versions={versions} currentId={character.current_identity_version_id} />
    </div>
  );
}

function LockDialog({ character, canonical, nextVersion }: { character: Character; canonical: LibraryImage[]; nextVersion: number }) {
  const [open, setOpen] = useState(false);
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set());
  const [notes, setNotes] = useState("");
  const { run, pending } = useAction();
  const chosen = canonical.filter((i) => !excluded.has(i.id));
  const missing = character.status === "archived" ? "Restore this character first."
    : !canonical.length ? "Promote at least one image to canonical first."
    : !character.base_identity_prompt ? "Write a base identity prompt first." : null;
  const toggle = (id: string) => setExcluded((set) => {
    const next = new Set(set);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {missing && <p id="lock-hint" className="text-sm text-muted-foreground">{missing}</p>}
        <Button disabled={!!missing} aria-describedby={missing ? "lock-hint" : undefined} onClick={() => setOpen(true)}><LockKeyholeIcon /> Lock identity</Button>
      </div>
      <Dialog open={open} onOpenChange={(next) => !pending && setOpen(next)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Lock identity version {nextVersion}</DialogTitle>
            <DialogDescription>Choose the references to include. The snapshot can&apos;t be changed later, and its images can&apos;t be deleted while the character exists.</DialogDescription>
          </DialogHeader>
          <ul className="grid grid-cols-4 gap-2" aria-label="Canonical references">
            {canonical.map((image) => {
              const on = !excluded.has(image.id);
              return (
                <li key={image.id}>
                  <button type="button" aria-pressed={on} aria-label={imageTitle(image)} onClick={() => toggle(image.id)}
                    className={cn("relative block w-full overflow-hidden rounded-md", on ? "ring-2 ring-identity" : "opacity-45")}>
                    <AssetImage src={image.thumb_url} alt="" className="aspect-[3/4] w-full object-cover" />
                    {on && <CheckIcon className="absolute top-1 right-1 size-5 rounded bg-identity p-0.5 text-identity-foreground" aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="grid gap-1.5">
            <Label htmlFor="revision-notes">Revision notes</Label>
            <Textarea id="revision-notes" value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} placeholder="What changed, and why" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={pending} onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={pending || !chosen.length || chosen.length > 100} onClick={() => run(
              () => lockIdentity({ characterId: character.id, assetIds: chosen.map((i) => i.id), notes }),
              { success: `Identity locked as version ${nextVersion}`, onSuccess: () => { setOpen(false); setNotes(""); } },
            )}>{pending ? "Locking…" : `Lock with ${plural(chosen.length, "reference")}`}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ReviewBoard({ characterId }: { characterId: string }) {
  return (
    <Section title="Review" description="Images move here only when you decide. Nothing becomes canonical on its own."
      action={<Button variant="outline" asChild><Link href={`/characters/${characterId}/gallery`}>Open gallery</Link></Button>}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">{BUCKETS.map((b) => <Bucket key={b.status} characterId={characterId} {...b} />)}</div>
    </Section>
  );
}

function Bucket({ characterId, status, title, empty }: { characterId: string } & (typeof BUCKETS)[number]) {
  const query = useImages({ character: characterId, status });
  const [viewing, setViewing] = useState<string | null>(null);
  return (
    <section aria-label={title}>
      <h3 className={cn("mb-2 text-sm text-muted-foreground", status === "canonical" && "text-identity")}>{title} <span className="font-mono text-xs">{query.isSuccess && query.total}</span></h3>
      {query.isPending ? <div className="flex gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 w-32 rounded-md" />)}</div>
        : query.isError ? <p className="text-sm text-destructive">{query.error.message}</p>
        : query.images.length === 0 ? <p className="rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground">{empty}</p> : (
          <ul className="flex gap-3 overflow-x-auto p-1 pb-3">
            {query.images.map((image) => (
              <li key={image.id} className="w-32 shrink-0">
                <button type="button" onClick={() => setViewing(image.id)} aria-label={`Open ${imageTitle(image)}`} className="mb-1.5 block w-full overflow-hidden rounded-md">
                  <AssetImage src={image.thumb_url} alt="" className="h-40 w-full object-cover" />
                </button>
                <StatusMenu images={[image]} size="sm" className="w-full justify-between" />
              </li>
            ))}
            {query.hasNextPage && <li className="flex items-center"><Button variant="ghost" onClick={() => query.fetchNextPage()}>Show more</Button></li>}
          </ul>
        )}
      <Lightbox images={query.images} currentId={viewing} onChange={setViewing} />
    </section>
  );
}

function ConsistencyCheck({ characterId, canonical }: { characterId: string; canonical: LibraryImage[] }) {
  const all = useImages({ character: characterId });
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [candidateId, setCandidateId] = useState<string | null>(null);
  const candidates = all.images.filter((i) => i.approval_status !== "canonical");
  const reference = canonical.find((i) => i.id === referenceId) ?? canonical[0];
  const candidate = candidates.find((i) => i.id === candidateId) ?? candidates[0];
  return (
    <Section title="Consistency check" description="Compare any image against a canonical reference. Zoom is linked so you can check features one by one.">
      {!reference || !candidate ? (
        <p className="rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground">You need one canonical reference and one other image to compare.</p>
      ) : (
        <>
          <ComparePanes key={`${reference.id}-${candidate.id}`} images={[reference, candidate]} className="h-[60dvh] min-h-80" />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Strip label="Canonical reference" images={canonical} value={reference.id} onChange={setReferenceId} />
            <Strip label="Image to check" images={candidates} value={candidate.id} onChange={setCandidateId} />
          </div>
        </>
      )}
    </Section>
  );
}

function Strip({ label, images, value, onChange }: { label: string; images: LibraryImage[]; value: string; onChange: (id: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex min-w-0 gap-1.5 overflow-x-auto p-1">
      {images.map((image) => (
        <button key={image.id} type="button" aria-pressed={image.id === value} aria-label={imageTitle(image)} onClick={() => onChange(image.id)}
          className={cn("shrink-0 overflow-hidden rounded", image.id === value ? "ring-2 ring-ring" : "opacity-60 hover:opacity-100")}>
          <AssetImage src={image.thumb_url} alt="" className="h-14 w-11 object-cover" />
        </button>
      ))}
    </div>
  );
}

function VersionHistory({ versions, currentId }: { versions: IdentityVersionDetail[]; currentId: string | null }) {
  return (
    <Section title="Identity versions">
      {versions.length === 0 ? <p className="rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground">Each time you lock the identity, a permanent version is added here.</p> : (
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-3">{versions.map((v) => <Version key={v.id} version={v} current={v.id === currentId} />)}</ol>
      )}
    </Section>
  );
}

function Version({ version: v, current }: { version: IdentityVersionDetail; current: boolean }) {
  const [viewing, setViewing] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [notes, setNotes] = useState(v.revision_notes);
  const { run, pending } = useAction();
  const attributes: [string, string][] = [
    ...APPEARANCE_FIELDS.flatMap((f): [string, string][] => (v[f.key] ? [[f.label, v[f.key]!]] : [])),
    ...Object.entries(toAttributes(v.custom_attributes)),
  ];
  return (
    <li className="rounded-lg border">
      <details className="group" open={current}>
        <summary className="flex cursor-pointer flex-wrap items-center gap-3 rounded-lg p-3 focus-visible:outline-2 focus-visible:outline-ring">
          <LockBadge version={v.version_number} className={current ? undefined : "bg-secondary text-secondary-foreground"} />
          <span className="text-sm">{formatDate(v.created_at)}</span>
          <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{v.revision_notes || plural(v.images.length, "reference")}</span>
          {current && <span className="text-xs text-identity">Current</span>}
        </summary>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 border-t p-4">
          <ul className="flex gap-2 overflow-x-auto p-1" aria-label={`References in version ${v.version_number}`}>
            {v.images.map((image) => (
              <li key={image.id} className="shrink-0">
                <button type="button" onClick={() => setViewing(image.id)} aria-label={`Open ${imageTitle(image)}`} className="block overflow-hidden rounded-md">
                  <AssetImage src={image.thumb_url} alt="" className="h-36 w-27 object-cover" />
                </button>
              </li>
            ))}
          </ul>
          <div>
            <h4 className="mb-1 text-sm font-medium">Base identity prompt</h4>
            <p className="bg-stage rounded-md p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap">{v.base_identity_prompt}</p>
          </div>
          {attributes.length > 0 && (
            <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
              {attributes.map(([label, value]) => <div key={label} className="flex gap-3"><dt className="w-36 shrink-0 text-muted-foreground">{label}</dt><dd className="min-w-0 break-words">{value}</dd></div>)}
            </dl>
          )}
          <div>
            <h4 className="mb-1 text-sm font-medium">Revision notes</h4>
            {editing ? (
              <div className="grid gap-2">
                <Textarea aria-label="Revision notes" value={notes} maxLength={4000} autoFocus onChange={(e) => setNotes(e.target.value)} />
                <div className="flex gap-2">
                  <Button size="sm" disabled={pending} onClick={() => run(() => saveRevisionNotes(v.id, notes), { success: "Notes saved", onSuccess: () => setEditing(false) })}>Save notes</Button>
                  <Button size="sm" variant="ghost" onClick={() => { setNotes(v.revision_notes); setEditing(false); }}>Cancel</Button>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <p className="text-sm whitespace-pre-wrap text-muted-foreground">{v.revision_notes || "No notes."}</p>
                <Button size="xs" variant="ghost" onClick={() => setEditing(true)}>{v.revision_notes ? "Edit" : "Add notes"}</Button>
              </div>
            )}
          </div>
        </div>
      </details>
      <Lightbox images={v.images} currentId={viewing} onChange={setViewing} />
    </li>
  );
}
