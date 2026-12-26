"use client";

import {
  ChevronLeftIcon, ChevronRightIcon, CopyIcon, DownloadIcon, HeartIcon, PanelRightIcon, PencilIcon, Trash2Icon, XIcon, ZoomInIcon, ZoomOutIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useImageActions, useLibraryOptions } from "@/hooks/use-images";
import { imageTitle } from "@/lib/domain";
import type { LibraryImage } from "@/lib/images/types";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import { MetadataForm } from "./metadata-form";
import { StatusMenu } from "./status-menu";
import { FIT, zoomBy, ZoomStage } from "./zoom-stage";

export function Lightbox({ images, currentId, onChange }: {
  images: LibraryImage[]; currentId: string | null; onChange: (id: string | null) => void;
}) {
  const index = images.findIndex((i) => i.id === currentId);
  const image = images[index];
  return (
    <Dialog open={!!image} onOpenChange={(open) => !open && onChange(null)}>
      <DialogContent showCloseButton={false} aria-describedby={undefined}
        className="inset-0 top-0 left-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-background p-0 ring-0 sm:max-w-none">
        {image && (
          <LightboxBody key={image.id} image={image} position={`${index + 1} of ${images.length}`}
            previous={images[index - 1]?.id} next={images[index + 1]?.id} onChange={onChange} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function LightboxBody({ image, position, previous, next, onChange }: {
  image: LibraryImage; position: string; previous?: string; next?: string; onChange: (id: string | null) => void;
}) {
  const [view, setView] = useState(FIT);
  const [editing, setEditing] = useState(false);
  const [panel, setPanel] = useState(true);
  const { toggleFavorite, remove } = useImageActions();
  const title = imageTitle(image);

  return (
    <div className="flex min-h-0 flex-1 flex-col"
      onKeyDown={(e) => {
        if (editing || (e.target as HTMLElement).closest("input, textarea, [role=menu]")) return;
        if (e.key === "ArrowLeft" && previous) onChange(previous);
        else if (e.key === "ArrowRight" && next) onChange(next);
        else if (e.key === "+" || e.key === "=") setView((v) => zoomBy(v, 1.5));
        else if (e.key === "-") setView((v) => zoomBy(v, 1 / 1.5));
        else if (e.key === "0") setView(FIT);
      }}>
      <div className="flex h-12 shrink-0 items-center gap-1 border-b px-2">
        <DialogClose asChild><Button variant="ghost" size="icon" aria-label="Close"><XIcon /></Button></DialogClose>
        <DialogTitle className="ml-1 min-w-0 truncate text-sm">{title}</DialogTitle>
        <DialogDescription className="ml-2 hidden shrink-0 font-mono text-xs sm:block">{position}</DialogDescription>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label="Zoom out" disabled={view.scale === 1} onClick={() => setView((v) => zoomBy(v, 1 / 1.5))}><ZoomOutIcon /></Button>
          <span className="hidden w-11 text-center font-mono text-xs text-muted-foreground sm:block">{Math.round(view.scale * 100)}%</span>
          <Button variant="ghost" size="icon" className="hidden sm:inline-flex" aria-label="Zoom in" onClick={() => setView((v) => zoomBy(v, 1.5))}><ZoomInIcon /></Button>
          <Button variant="ghost" size="icon" aria-pressed={image.is_favorite} aria-label={image.is_favorite ? "Remove from favorites" : "Add to favorites"} onClick={() => toggleFavorite(image)}>
            <HeartIcon className={cn(image.is_favorite && "fill-current")} />
          </Button>
          <Button variant="ghost" size="icon" asChild><a href={`/api/images/${image.id}/download`} aria-label="Download original"><DownloadIcon /></a></Button>
          <Button variant="ghost" size="icon" aria-label="Delete image" onClick={() => void remove([image], () => onChange(next ?? previous ?? null))}><Trash2Icon /></Button>
          <Button variant="ghost" size="icon" aria-label="Toggle details" aria-pressed={panel} onClick={() => setPanel(!panel)}><PanelRightIcon /></Button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="bg-stage relative flex min-h-0 min-w-0 flex-1">
          <ZoomStage src={image.full_url} alt={title} view={view} onViewChange={setView} className="flex-1" />
          {previous && <NavButton side="left" onClick={() => onChange(previous)} />}
          {next && <NavButton side="right" onClick={() => onChange(next)} />}
        </div>
        {panel && (
          <aside className="h-[45dvh] shrink-0 overflow-y-auto border-t p-4 pb-0 md:h-auto md:w-80 md:border-t-0 md:border-l" aria-label="Image details">
            {editing ? <MetadataForm image={image} onDone={() => setEditing(false)} /> : <Details image={image} onEdit={() => setEditing(true)} />}
          </aside>
        )}
      </div>
    </div>
  );
}

function NavButton({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <Button variant="secondary" size="icon-lg" onClick={onClick} aria-label={side === "left" ? "Previous image" : "Next image"}
      className={cn("absolute top-1/2 -translate-y-1/2 opacity-80 hover:opacity-100", side === "left" ? "left-3" : "right-3")}>
      {side === "left" ? <ChevronLeftIcon /> : <ChevronRightIcon />}
    </Button>
  );
}

function Details({ image, onEdit }: { image: LibraryImage; onEdit: () => void }) {
  const { collections } = useLibraryOptions();
  const rows: [string, React.ReactNode][] = [
    ["Character", image.character_id && <Link className="underline underline-offset-3" href={`/characters/${image.character_id}`}>{image.character_name}</Link>],
    ["Scene", image.scene], ["Location", image.location], ["Outfit", image.outfit], ["Outfit preset", image.outfit_name],
    ["Pose", image.pose], ["Expression", image.expression], ["Lighting", image.lighting], ["Camera angle", image.camera_angle],
    ["Art style", image.art_style], ["Provider", image.provider], ["Model", image.model_name], ["Seed", image.seed],
    ["Identity", image.identity_version_number && `Version ${image.identity_version_number}`],
    ["References", image.reference_asset_ids.length || null],
    ["Generated", image.generated_at && formatDate(image.generated_at)],
    ["Collections", collections.filter((c) => image.collection_ids.includes(c.id)).map((c) => c.name).join(", ")],
    ["Tags", image.tag_names.join(", ")],
    ["Added", formatDate(image.created_at)],
    ["File", `${image.width} × ${image.height}, ${formatBytes(image.size_bytes)}`],
  ];
  return (
    <div className="grid gap-4 pb-4">
      <div className="flex items-center justify-between">
        <StatusMenu images={[image]} />
        <Button variant="ghost" onClick={onEdit}><PencilIcon /> Edit details</Button>
      </div>
      {image.description && <p className="text-sm whitespace-pre-wrap">{image.description}</p>}
      <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-y-2 text-sm">
        {rows.filter(([, value]) => value).map(([label, value]) => (
          <div key={label} className="contents"><dt className="text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd></div>
        ))}
      </dl>
      {image.prompt && <PromptBlock label="Prompt" text={image.prompt} />}
      {image.negative_prompt && <PromptBlock label="Negative prompt" text={image.negative_prompt} />}
    </div>
  );
}

function PromptBlock({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm text-muted-foreground">
        {label}
        <Button variant="ghost" size="icon-sm" aria-label={`Copy ${label.toLowerCase()}`}
          onClick={() => navigator.clipboard.writeText(text).then(() => toast.success("Copied"), () => toast.error("Your browser blocked copying."))}>
          <CopyIcon />
        </Button>
      </div>
      <p className="bg-stage max-h-56 overflow-y-auto rounded-md p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap">{text}</p>
    </div>
  );
}
