"use client";

import { CheckIcon, ImagesIcon, Loader2Icon, UploadIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AssetImage } from "@/components/common/asset-image";
import { FilterSelect, SearchInput } from "@/components/common/controls";
import { EmptyState } from "@/components/common/layout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useImages, useLibraryOptions } from "@/hooks/use-images";
import { APPROVAL_STATUS, imageTitle, labelOptions, type ApprovalStatus } from "@/lib/domain";
import type { LibraryImage } from "@/lib/images/types";
import { uploadImage } from "@/lib/images/upload";
import { ACCEPT } from "@/lib/images/validation";
import { cn, plural } from "@/lib/utils";

/** Chooses existing images, or uploads a new one in place. */
export function AssetPicker(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  characterId?: string;
  multiple?: boolean;
  onPick: (images: Pick<LibraryImage, "id">[]) => void;
}) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="flex h-[min(44rem,90dvh)] flex-col sm:max-w-3xl">
        {/* Mounted only while open, so every opening starts fresh. */}
        <PickerBody {...props} />
      </DialogContent>
    </Dialog>
  );
}

function PickerBody({ onOpenChange, title, description, characterId, multiple, onPick }: Parameters<typeof AssetPicker>[0]) {
  const [q, setQ] = useState("");
  const [character, setCharacter] = useState(characterId ?? "");
  const [status, setStatus] = useState("");
  const [picked, setPicked] = useState<LibraryImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { characters } = useLibraryOptions();
  const query = useImages({
    q: q || undefined, character: character || undefined, status: (status || undefined) as ApprovalStatus | undefined,
  });

  const finish = (images: Pick<LibraryImage, "id">[]) => {
    onPick(images);
    onOpenChange(false);
  };
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      finish([...picked, { id: await uploadImage(file, { characterId: characterId ?? (character || null) }) }]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
      setUploading(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className={description ? undefined : "sr-only"}>{description ?? "Choose from your image library."}</DialogDescription>
      </DialogHeader>
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Search images" onSearch={setQ} className="sm:w-52" />
        <FilterSelect label="Character" value={character} onChange={setCharacter} allLabel="All characters"
          options={characters.map((c) => ({ value: c.id, label: c.name }))} />
        <FilterSelect label="Status" value={status} onChange={setStatus} allLabel="Any status" options={labelOptions(APPROVAL_STATUS)} />
        <Button variant="outline" className="ml-auto" disabled={uploading} onClick={() => fileInput.current?.click()}>
          {uploading ? <Loader2Icon className="animate-spin" /> : <UploadIcon />} {uploading ? "Uploading…" : "Upload new"}
        </Button>
        <input ref={fileInput} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} aria-label="Upload a new image"
          onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto p-1">
        {query.isPending ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="aspect-[3/4]" />)}</div>
        ) : query.isError ? (
          <EmptyState icon={ImagesIcon} title="Images didn't load" description={query.error.message}>
            <Button variant="outline" onClick={() => query.refetch()}>Try again</Button>
          </EmptyState>
        ) : query.images.length === 0 ? (
          <EmptyState icon={ImagesIcon} title="No images here" description="Change the filters or upload a new image." />
        ) : (
          <>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {query.images.map((image) => {
                const on = picked.some((p) => p.id === image.id);
                return (
                  <li key={image.id}>
                    <button type="button" aria-pressed={multiple ? on : undefined} aria-label={imageTitle(image)}
                      className={cn("relative block w-full overflow-hidden rounded-md", on && "ring-2 ring-ring ring-offset-2 ring-offset-popover")}
                      onClick={() => {
                        if (!multiple) return finish([image]);
                        setPicked(on ? picked.filter((p) => p.id !== image.id) : [...picked, image]);
                      }}>
                      <AssetImage src={image.thumb_url} alt="" className="aspect-[3/4] w-full object-contain" />
                      {on && <CheckIcon className="absolute top-1.5 right-1.5 size-5 rounded bg-foreground p-0.5 text-background" aria-hidden />}
                    </button>
                  </li>
                );
              })}
            </ul>
            {query.hasNextPage && (
              <Button variant="ghost" className="mt-3 w-full" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
                {query.isFetchingNextPage ? "Loading…" : "Show more"}
              </Button>
            )}
          </>
        )}
      </div>
      {multiple && (
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!picked.length} onClick={() => finish(picked)}>{picked.length ? `Add ${plural(picked.length, "image")}` : "Add images"}</Button>
        </div>
      )}
    </>
  );
}

/** Small strip of chosen images with add and remove, for use inside forms. */
export function ImageListInput({ value, onChange, title, characterId }: {
  value: string[]; onChange: (ids: string[]) => void; title: string; characterId?: string;
}) {
  const [open, setOpen] = useState(false);
  const { images } = useImages({ ids: value }, value.length > 0);
  const known = new Map(images.map((i) => [i.id, i]));
  return (
    <div className="flex flex-wrap gap-2">
      {value.map((id) => (
        <button key={id} type="button" className="group relative overflow-hidden rounded-md" onClick={() => onChange(value.filter((v) => v !== id))}
          aria-label={`Remove ${known.has(id) ? imageTitle(known.get(id)!) : "image"}`}>
          <AssetImage src={known.get(id)?.thumb_url} alt="" className="size-14 object-cover" />
          <span className="absolute inset-0 hidden items-center justify-center bg-black/60 text-xs text-white group-hover:flex group-focus-visible:flex">Remove</span>
        </button>
      ))}
      <Button type="button" variant="outline" size="sm" className="h-14" onClick={() => setOpen(true)}>Add images</Button>
      <AssetPicker open={open} onOpenChange={setOpen} title={title} characterId={characterId} multiple
        onPick={(picked) => onChange([...new Set([...value, ...picked.map((p) => p.id)])].slice(0, 20))} />
    </div>
  );
}
