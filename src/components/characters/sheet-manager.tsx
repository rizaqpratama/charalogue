"use client";

import { FileImageIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { AssetImage } from "@/components/common/asset-image";
import { useConfirm } from "@/components/common/confirm";
import { FilterSelect } from "@/components/common/controls";
import { SchemaForm, TextField } from "@/components/common/form";
import { EmptyState, Section } from "@/components/common/layout";
import { AssetPicker } from "@/components/images/asset-picker";
import { Lightbox } from "@/components/images/lightbox";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAction } from "@/hooks/use-action";
import { SHEET_SLOTS, type SheetSlot } from "@/lib/domain";
import type { LibraryImage } from "@/lib/images/types";
import { cn } from "@/lib/utils";
import { activateSheet, createSheet, deleteSheet, renameSheet, setSheetImage } from "@/server/actions/characters";
import type { SheetDetail } from "@/server/repositories/characters";

type Target = SheetSlot | "full_sheet";
const nameSchema = z.object({ name: z.string().trim().min(1, "Name this version.").max(120) });
const labelOf = (target: Target) => (target === "full_sheet" ? "Complete sheet" : SHEET_SLOTS[target]);

export function SheetManager({ characterId, sheets }: { characterId: string; sheets: SheetDetail[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [naming, setNaming] = useState<"new" | "rename" | null>(null);
  const [picking, setPicking] = useState<Target | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const sheet = sheets.find((s) => s.id === selectedId) ?? sheets.find((s) => s.is_active) ?? sheets[0];

  const nameDialog = (
    <Dialog open={!!naming} onOpenChange={(open) => !open && setNaming(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{naming === "rename" ? "Rename version" : "New sheet version"}</DialogTitle>
          <DialogDescription>{naming === "rename" ? "The images stay as they are." : "Starts empty. Your other versions stay unchanged."}</DialogDescription>
        </DialogHeader>
        <SchemaForm schema={nameSchema} submitLabel={naming === "rename" ? "Rename" : "Create version"}
          defaultValues={{ name: naming === "rename" && sheet ? sheet.name : `Sheet ${(sheets[0]?.version_number ?? 0) + 1}` }}
          action={async ({ name }) => (naming === "rename" && sheet ? renameSheet(sheet.id, name) : createSheet(characterId, name))}
          onSuccess={(created) => { if (created) setSelectedId(created.id); setNaming(null); }} onCancel={() => setNaming(null)}>
          <TextField name="name" label="Name" autoFocus />
        </SchemaForm>
      </DialogContent>
    </Dialog>
  );

  if (!sheet) {
    return (
      <>
        <EmptyState icon={FileImageIcon} title="No character sheet yet" description="Collect the reference views that define this character: face, front, side, back, expressions.">
          <Button onClick={() => setNaming("new")}><PlusIcon /> Create character sheet</Button>
        </EmptyState>
        {nameDialog}
      </>
    );
  }

  const images = [sheet.full_sheet, ...Object.values(sheet.slots)].filter((i): i is LibraryImage => !!i);
  const unique = [...new Map(images.map((i) => [i.id, i])).values()];
  const setSlot = (slot: Target, assetId: string | null) => run(() => setSheetImage(sheet.id, slot, assetId));
  const remove = async () => {
    const ok = await confirm({ title: `Delete ${sheet.name}?`, description: "The slot assignments are deleted. The images stay in the gallery.", action: "Delete version" });
    if (ok) run(() => deleteSheet(sheet.id), { success: "Sheet version deleted", onSuccess: () => setSelectedId(null) });
  };
  const slot = (target: Target, image: LibraryImage | null | undefined, className: string) => (
    <Slot key={target} label={labelOf(target)} image={image ?? null} className={className} disabled={pending}
      onPick={() => setPicking(target)} onClear={() => setSlot(target, null)} onView={() => image && setViewing(image.id)} />
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <FilterSelect label="Sheet version" value={sheet.id} onChange={setSelectedId} className="max-w-72"
          options={sheets.map((s) => ({ value: s.id, label: `v${s.version_number} ${s.name}${s.is_active ? " (active)" : ""}` }))} />
        {sheet.is_active ? <span className="text-sm text-muted-foreground">Active version</span>
          : <Button variant="outline" disabled={pending} onClick={() => run(() => activateSheet(sheet.id), { success: `${sheet.name} is now active` })}>Make active</Button>}
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="icon" aria-label="Rename version" onClick={() => setNaming("rename")}><PencilIcon /></Button>
          <Button variant="ghost" size="icon" aria-label="Delete version" disabled={pending} onClick={() => void remove()}><Trash2Icon /></Button>
          <Button variant="outline" onClick={() => setNaming("new")}><PlusIcon /> New version</Button>
        </div>
      </div>
      <div className="grid gap-8">
        <Section title="Reference views">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {(Object.keys(SHEET_SLOTS) as SheetSlot[]).map((key) => slot(key, sheet.slots[key], "aspect-[3/4]"))}
          </div>
        </Section>
        <Section title="Complete sheet" description="Already have everything on one image? Keep it here.">
          {slot("full_sheet", sheet.full_sheet, "aspect-video max-w-3xl")}
        </Section>
      </div>
      {nameDialog}
      <AssetPicker open={!!picking} onOpenChange={(open) => !open && setPicking(null)} characterId={characterId}
        title={picking ? `Choose an image: ${labelOf(picking)}` : ""} onPick={([image]) => picking && setSlot(picking, image.id)} />
      <Lightbox images={unique} currentId={viewing} onChange={setViewing} />
    </div>
  );
}

function Slot({ label, image, className, disabled, onPick, onClear, onView }: {
  label: string; image: LibraryImage | null; className: string; disabled: boolean; onPick: () => void; onClear: () => void; onView: () => void;
}) {
  return (
    <div className="min-w-0">
      {image ? (
        <button type="button" onClick={onView} aria-label={`View ${label}`} className={cn("block w-full overflow-hidden rounded-lg", className)}>
          <AssetImage src={image.thumb_url} alt="" className="size-full object-contain" />
        </button>
      ) : (
        <button type="button" onClick={onPick} disabled={disabled} aria-label={`Add ${label}`}
          className={cn("flex w-full items-center justify-center rounded-lg border border-dashed text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground", className)}>
          <PlusIcon className="size-5" aria-hidden />
        </button>
      )}
      <div className="flex min-h-8 items-center gap-1 text-sm">
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {image && (
          <>
            <Button variant="ghost" size="xs" disabled={disabled} onClick={onPick} aria-label={`Replace ${label}`}>Replace</Button>
            <Button variant="ghost" size="xs" disabled={disabled} onClick={onClear} aria-label={`Clear ${label}`}>Clear</Button>
          </>
        )}
      </div>
    </div>
  );
}
