"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CheckIcon, CircleAlertIcon, ImageUpIcon, Loader2Icon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { FilterSelect } from "@/components/common/controls";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useLibraryOptions } from "@/hooks/use-images";
import { uploadImage } from "@/lib/images/upload";
import { ACCEPT, validateImageFile } from "@/lib/images/validation";
import { cn, formatBytes, plural } from "@/lib/utils";

type Item = { key: string; file: File; preview: string; state: "ready" | "uploading" | "done" | "error"; error?: string };
const CONCURRENCY = 3;

export function Dropzone({ onFiles, multiple = true, className, children }: {
  onFiles: (files: File[]) => void; multiple?: boolean; className?: string; children?: React.ReactNode;
}) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const files = [...e.dataTransfer.files];
        if (files.length) onFiles(multiple ? files : files.slice(0, 1));
      }}
      className={cn("flex flex-col items-center rounded-lg border border-dashed px-4 py-8 text-center transition-colors",
        over && "border-ring bg-accent", className)}
    >
      <ImageUpIcon className="mb-2 size-5 text-muted-foreground" aria-hidden />
      {children ?? <p className="text-sm">Drop images here</p>}
      <p className="mt-0.5 mb-3 text-xs text-muted-foreground">JPEG, PNG, WebP or AVIF, up to 25 MB each</p>
      <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>Choose files</Button>
      <input
        ref={input} id={inputId} type="file" accept={ACCEPT} multiple={multiple} className="sr-only" tabIndex={-1} aria-label="Choose image files"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
    </div>
  );
}

export function UploadDialog({ characterId, collectionId, defaultOpen = false, children }: {
  /** Fixes the destination character. Omit to let the user choose. */
  characterId?: string;
  collectionId?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [items, setItems] = useState<Item[]>([]);
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const { characters } = useLibraryOptions();
  const queryClient = useQueryClient();
  const router = useRouter();

  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  const release = (item: Item) => {
    URL.revokeObjectURL(item.preview);
    previews.current.delete(item.preview);
  };

  const add = (files: File[]) => setItems((current) => [
    ...current,
    ...files.map((file): Item => {
      const error = validateImageFile(file) ?? undefined;
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return { key: crypto.randomUUID(), file, preview, state: error ? "error" : "ready", error };
    }),
  ]);
  const update = (key: string, change: Partial<Item>) =>
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...change } : item)));

  const uploadable = items.filter((i) => i.state === "ready" || (i.state === "error" && !validateImageFile(i.file)));
  const finished = items.length > 0 && items.every((i) => i.state === "done");

  const upload = async () => {
    setBusy(true);
    const queue = [...uploadable];
    const worker = async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        update(item.key, { state: "uploading", error: undefined });
        try {
          await uploadImage(item.file, { characterId: characterId ?? (target || null), collectionId });
          update(item.key, { state: "done" });
        } catch (error) {
          update(item.key, { state: "error", error: error instanceof Error ? error.message : "Upload failed." });
        }
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    setBusy(false);
    void queryClient.invalidateQueries({ queryKey: ["images"] });
    router.refresh();
  };

  const close = () => {
    items.forEach(release);
    setItems([]);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : !busy && close())}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] grid-rows-[auto_auto_minmax(0,1fr)_auto] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Upload images</DialogTitle>
          <DialogDescription>New images start as unreviewed. You decide which ones become canonical.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          {!characterId && (
            <FilterSelect label="Character" value={target} onChange={setTarget} allLabel="No character" className="max-w-none w-full"
              options={characters.map((c) => ({ value: c.id, label: c.name }))} />
          )}
          <Dropzone onFiles={add} className={cn(items.length > 0 && "py-4")} />
        </div>
        <ul className="grid content-start gap-1 overflow-y-auto" aria-label="Files to upload">
          {items.map((item) => (
            <li key={item.key} className="flex items-center gap-3 rounded-md p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.preview} alt="" className="bg-stage size-11 shrink-0 rounded object-contain" />
              <div className="min-w-0 flex-1">
                <p className="truncate">{item.file.name}</p>
                <p className={cn("text-xs text-muted-foreground", item.error && "text-destructive")}>{item.error ?? formatBytes(item.file.size)}</p>
              </div>
              {item.state === "uploading" && <Loader2Icon className="size-4 animate-spin" aria-label="Uploading" />}
              {item.state === "done" && <CheckIcon className="size-4" aria-label="Uploaded" />}
              {item.state === "error" && <CircleAlertIcon className="size-4 text-destructive" aria-label="Failed" />}
              {!busy && item.state !== "done" && (
                <Button variant="ghost" size="icon-sm" aria-label={`Remove ${item.file.name}`}
                  onClick={() => { release(item); setItems((all) => all.filter((i) => i.key !== item.key)); }}>
                  <XIcon />
                </Button>
              )}
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-end gap-2">
          {finished ? <Button onClick={close}>Done</Button> : (
            <Button onClick={upload} disabled={busy || !uploadable.length}>
              {busy ? "Uploading…" : uploadable.length ? `Upload ${plural(uploadable.length, "image")}` : "Upload"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
