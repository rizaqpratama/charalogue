"use client";

import { useState } from "react";
import { AssetImage } from "@/components/common/asset-image";
import { imageTitle } from "@/lib/domain";
import type { LibraryImage } from "@/lib/images/types";
import { Lightbox } from "./lightbox";

/** One row at a shared height; each image keeps its own proportions. */
export function RecentImages({ images }: { images: LibraryImage[] }) {
  const [current, setCurrent] = useState<string | null>(null);
  return (
    <>
      <ul className="flex gap-2 overflow-x-auto p-1 pb-3">
        {images.map((image) => (
          <li key={image.id} className="shrink-0">
            <button type="button" onClick={() => setCurrent(image.id)} aria-label={`Open ${imageTitle(image)}`} className="block overflow-hidden rounded-md">
              <AssetImage src={image.thumb_url} alt="" width={image.width} height={image.height} className="h-44 w-auto" style={{ aspectRatio: `${image.width} / ${image.height}` }} />
            </button>
          </li>
        ))}
      </ul>
      <Lightbox images={images} currentId={current} onChange={setCurrent} />
    </>
  );
}
