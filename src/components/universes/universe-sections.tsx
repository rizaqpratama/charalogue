"use client";

import { ArrowDownIcon, ArrowUpIcon, CameraIcon, PencilIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AssetImage } from "@/components/common/asset-image";
import { useConfirm } from "@/components/common/confirm";
import { SchemaForm, str, TextareaField, TextField } from "@/components/common/form";
import { Section } from "@/components/common/layout";
import { AssetPicker } from "@/components/images/asset-picker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAction } from "@/hooks/use-action";
import type { LibraryImage } from "@/lib/images/types";
import { eventSchema, locationSchema } from "@/lib/schemas";
import type { Tables } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { deleteEvent, deleteLocation, deleteUniverse, reorderEvents, saveEvent, saveLocation, setUniverseCover, setUniverseMember } from "@/server/actions/library";
import type { UniverseMember } from "@/server/repositories/library";
import { UniverseDialog } from "./universe-dialog";

const emptyNote = "rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground";

export function UniverseHeader({ universe: u, cover }: { universe: Tables<"universes">; cover: LibraryImage | null }) {
  const [picking, setPicking] = useState(false);
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const router = useRouter();
  const remove = async () => {
    if (await confirm({ title: `Delete ${u.name}?`, description: "Its notes, locations and timeline are deleted. The characters are kept.", action: "Delete universe" }))
      run(() => deleteUniverse(u.id), { success: "Universe deleted", onSuccess: () => router.push("/universes") });
  };
  return (
    <header className="mb-8">
      <div className="relative">
        <AssetImage src={cover?.full_url} alt={cover ? `Cover image of ${u.name}` : "Cover"} eager className={cn("w-full rounded-lg object-cover", cover ? "h-44 sm:h-72" : "h-28 sm:h-36")} />
        <div className="absolute top-3 right-3 flex gap-1.5">
          {cover && <Button variant="secondary" size="sm" disabled={pending} onClick={() => run(() => setUniverseCover(u.id, null))}>Remove cover</Button>}
          <Button variant="secondary" size="sm" disabled={pending} onClick={() => setPicking(true)}><CameraIcon /> Change cover</Button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h1 className="text-2xl font-semibold tracking-tight">{u.name}</h1>{u.genre && <p className="mt-0.5 text-sm text-muted-foreground">{u.genre}</p>}</div>
        <div className="flex gap-1">
          <UniverseDialog universe={u}><Button variant="outline"><PencilIcon /> Edit</Button></UniverseDialog>
          <Button variant="ghost" size="icon" aria-label="Delete universe" disabled={pending} onClick={() => void remove()}><Trash2Icon /></Button>
        </div>
      </div>
      {u.description && <p className="mt-3 max-w-prose whitespace-pre-wrap text-muted-foreground">{u.description}</p>}
      <AssetPicker open={picking} onOpenChange={setPicking} title="Choose a cover image" onPick={([image]) => run(() => setUniverseCover(u.id, image.id), { success: "Cover updated" })} />
    </header>
  );
}

export function Members({ universeId, members, characters }: { universeId: string; members: UniverseMember[]; characters: { id: string; name: string }[] }) {
  const { run, pending } = useAction();
  const others = characters.filter((c) => !members.some((m) => m.id === c.id));
  return (
    <Section title="Characters" action={
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="outline" disabled={pending}><PlusIcon /> Add character</Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="max-h-80">
          {others.map((c) => <DropdownMenuItem key={c.id} onSelect={() => run(() => setUniverseMember(universeId, c.id, true), { success: `${c.name} added` })}>{c.name}</DropdownMenuItem>)}
          {others.length > 0 && <DropdownMenuSeparator />}
          <DropdownMenuItem asChild><Link href={`/characters/new?universe=${universeId}`}>Create new character</Link></DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    }>
      {members.length === 0 ? <p className={emptyNote}>No one lives here yet.</p> : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-6">
          {members.map((m) => (
            <li key={m.id} className="group relative">
              <AssetImage src={m.image_url} alt="" className="aspect-[4/5] w-full rounded-lg object-cover" />
              <h3 className="mt-1.5 truncate text-sm font-medium"><Link href={`/characters/${m.id}`} className="after:absolute after:inset-0">{m.name}</Link></h3>
              {m.occupation && <p className="truncate text-xs text-muted-foreground">{m.occupation}</p>}
              <Button variant="secondary" size="icon-sm" disabled={pending} aria-label={`Remove ${m.name} from this universe`}
                className="absolute top-1.5 right-1.5 z-10 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                onClick={() => run(() => setUniverseMember(universeId, m.id, false), { success: `${m.name} removed from this universe` })}><XIcon /></Button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function EntryDialog({ open, onClose, title, description, children }: {
  open: boolean; onClose: () => void; title: string; description: string; children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function Locations({ universeId, locations }: { universeId: string; locations: Tables<"universe_locations">[] }) {
  const [editing, setEditing] = useState<Tables<"universe_locations"> | "new" | null>(null);
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const item = editing === "new" ? null : editing;
  return (
    <Section title="Locations" action={<Button variant="outline" onClick={() => setEditing("new")}><PlusIcon /> Add location</Button>}>
      {locations.length === 0 ? <p className={emptyNote}>Places worth returning to: a harbor, a kitchen, a ruined station.</p> : (
        <ul className="divide-y">
          {locations.map((l) => (
            <li key={l.id} className="flex items-start gap-1 py-3">
              <div className="min-w-0 flex-1"><h3 className="text-sm font-medium">{l.name}</h3>{l.description && <p className="mt-0.5 text-sm whitespace-pre-wrap text-muted-foreground">{l.description}</p>}</div>
              <Button variant="ghost" size="icon-sm" aria-label={`Edit ${l.name}`} onClick={() => setEditing(l)}><PencilIcon /></Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Delete ${l.name}`} disabled={pending} onClick={async () => {
                if (await confirm({ title: `Delete ${l.name}?`, description: "This location is deleted permanently.", action: "Delete location" })) run(() => deleteLocation(l.id), { success: "Location deleted" });
              }}><Trash2Icon /></Button>
            </li>
          ))}
        </ul>
      )}
      <EntryDialog open={!!editing} onClose={() => setEditing(null)} title={item ? "Edit location" : "Add location"} description="A place in this universe.">
        <SchemaForm schema={locationSchema} submitLabel="Save location" onCancel={() => setEditing(null)} onSuccess={() => setEditing(null)}
          defaultValues={{ name: str(item?.name), description: str(item?.description) }} action={(form) => saveLocation(universeId, item?.id ?? null, form)}>
          <TextField name="name" label="Name" autoFocus />
          <TextareaField name="description" label="Description" />
        </SchemaForm>
      </EntryDialog>
    </Section>
  );
}

export function Timeline({ universeId, events }: { universeId: string; events: Tables<"universe_events">[] }) {
  const [editing, setEditing] = useState<Tables<"universe_events"> | "new" | null>(null);
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const item = editing === "new" ? null : editing;
  const shift = (index: number, by: number) => {
    const ids = events.map((e) => e.id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    run(() => reorderEvents(universeId, ids));
  };
  return (
    <Section title="Timeline" action={<Button variant="outline" onClick={() => setEditing("new")}><PlusIcon /> Add event</Button>}>
      {events.length === 0 ? <p className={emptyNote}>Events that shaped this world, in the order they happened.</p> : (
        <ol className="border-l pl-4">
          {events.map((e, i) => (
            <li key={e.id} className="relative flex items-start gap-1 pb-5 last:pb-0 before:absolute before:top-1.5 before:-left-[1.28rem] before:size-2 before:rounded-full before:bg-muted-foreground">
              <div className="min-w-0 flex-1">
                {e.date_label && <p className="font-mono text-xs text-muted-foreground">{e.date_label}</p>}
                <h3 className="text-sm font-medium">{e.title}</h3>{e.description && <p className="mt-0.5 text-sm whitespace-pre-wrap text-muted-foreground">{e.description}</p>}
              </div>
              <Button variant="ghost" size="icon-sm" aria-label={`Move ${e.title} earlier`} disabled={pending || i === 0} onClick={() => shift(i, -1)}><ArrowUpIcon /></Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Move ${e.title} later`} disabled={pending || i === events.length - 1} onClick={() => shift(i, 1)}><ArrowDownIcon /></Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Edit ${e.title}`} onClick={() => setEditing(e)}><PencilIcon /></Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Delete ${e.title}`} disabled={pending} onClick={async () => {
                if (await confirm({ title: `Delete ${e.title}?`, description: "This event is deleted permanently.", action: "Delete event" })) run(() => deleteEvent(e.id), { success: "Event deleted" });
              }}><Trash2Icon /></Button>
            </li>
          ))}
        </ol>
      )}
      <EntryDialog open={!!editing} onClose={() => setEditing(null)} title={item ? "Edit event" : "Add event"} description="Dates can follow any calendar you invent.">
        <SchemaForm schema={eventSchema} submitLabel="Save event" onCancel={() => setEditing(null)} onSuccess={() => setEditing(null)}
          defaultValues={{ title: str(item?.title), date_label: str(item?.date_label), description: str(item?.description) }} action={(form) => saveEvent(universeId, item?.id ?? null, form)}>
          <TextField name="title" label="Event" autoFocus />
          <TextField name="date_label" label="When" placeholder="Year 412, first frost" />
          <TextareaField name="description" label="Description" />
        </SchemaForm>
      </EntryDialog>
    </Section>
  );
}
