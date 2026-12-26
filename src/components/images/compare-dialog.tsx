"use client";

import { LinkIcon, UnlinkIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";
import { useState } from "react";
import { ApprovalBadge } from "@/components/common/badges";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { imageTitle } from "@/lib/domain";
import type { LibraryImage } from "@/lib/images/types";
import { cn } from "@/lib/utils";
import { FIT, zoomBy, ZoomStage, type View } from "./zoom-stage";

export const MAX_COMPARE = 4;

/** Side-by-side panes. Linked zoom keeps the same region in view everywhere, for checking features. */
export function ComparePanes({ images, className }: { images: LibraryImage[]; className?: string }) {
  const [linked, setLinked] = useState(true);
  const [views, setViews] = useState<Record<string, View>>({});
  const viewOf = (id: string) => views[id] ?? FIT;
  const change = (id: string | null, update: (view: View) => View) =>
    setViews((current) => {
      const base = current[id ?? images[0].id] ?? FIT;
      if (linked || id === null) {
        if (linked) {
          const next = update(base);
          return Object.fromEntries(images.map((i) => [i.id, next]));
        }
        return Object.fromEntries(images.map((i) => [i.id, update(current[i.id] ?? FIT)]));
      }
      return { ...current, [id]: update(base) };
    });

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div className="flex items-center gap-1 pb-2">
        <Button variant="ghost" size="icon" aria-label="Zoom out" onClick={() => change(null, (v) => zoomBy(v, 1 / 1.5))}><ZoomOutIcon /></Button>
        <Button variant="ghost" size="icon" aria-label="Zoom in" onClick={() => change(null, (v) => zoomBy(v, 1.5))}><ZoomInIcon /></Button>
        <Button variant="ghost" onClick={() => setViews({})}>Fit</Button>
        <Button variant="ghost" aria-pressed={linked} onClick={() => setLinked(!linked)}>
          {linked ? <LinkIcon /> : <UnlinkIcon />} {linked ? "Zoom linked" : "Zoom separate"}
        </Button>
      </div>
      <div className={cn("grid min-h-0 flex-1 gap-2", images.length > 2 ? "grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none" : "grid-cols-2")}>
        {images.map((image) => (
          <figure key={image.id} className="flex min-h-0 min-w-0 flex-col">
            <ZoomStage src={image.full_url} alt={imageTitle(image)} view={viewOf(image.id)}
              onViewChange={(update) => change(image.id, update)} className="bg-stage min-h-40 flex-1 rounded-md" />
            <figcaption className="flex items-center gap-2 pt-2 text-sm">
              <ApprovalBadge status={image.approval_status} />
              <span className="truncate">{imageTitle(image)}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export function CompareDialog({ images, open, onOpenChange }: { images: LibraryImage[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[94dvh] max-w-[calc(100%-1.5rem)] flex-col sm:max-w-[calc(100%-3rem)]">
        <DialogTitle>Compare images</DialogTitle>
        <DialogDescription className="sr-only">Scroll or double-click to zoom, drag to move.</DialogDescription>
        {images.length > 0 && <ComparePanes images={images} className="flex-1" />}
      </DialogContent>
    </Dialog>
  );
}
