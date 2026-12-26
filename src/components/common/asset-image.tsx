"use client";

import { ImageOffIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Thumbnails are resized at upload and served from short-lived signed URLs, so next/image
 * would add a second resize and a cache keyed on URLs that change every hour.
 */
export function AssetImage({ src, alt, className, eager, ...props }: {
  src: string | null | undefined; alt: string; className?: string; eager?: boolean;
} & Omit<React.ComponentProps<"img">, "src" | "alt">) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) {
    return (
      <span className={cn("bg-stage flex items-center justify-center text-muted-foreground", className)} role="img" aria-label={src ? `${alt} (unavailable)` : `${alt} (no image)`}>
        <ImageOffIcon className="size-5 opacity-50" aria-hidden />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...props} src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" draggable={false}
      className={cn("bg-stage", className)} onError={() => setFailedSrc(src)} />
  );
}
