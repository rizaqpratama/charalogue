"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

/** x and y are fractions of the pane, so one view can drive panes of any size. */
export type View = { scale: number; x: number; y: number };
export const FIT: View = { scale: 1, x: 0, y: 0 };
const MAX_SCALE = 8;

export function zoomBy(view: View, factor: number, at = { x: 0, y: 0 }): View {
  const scale = Math.min(MAX_SCALE, Math.max(1, view.scale * factor));
  if (scale === 1) return FIT;
  const k = scale / view.scale;
  return clamp({ scale, x: at.x - (at.x - view.x) * k, y: at.y - (at.y - view.y) * k });
}

function clamp(view: View): View {
  const limit = (view.scale - 1) / 2;
  const bound = (n: number) => Math.min(limit, Math.max(-limit, n));
  return { ...view, x: bound(view.x), y: bound(view.y) };
}

export function ZoomStage({ src, alt, view, onViewChange, className }: {
  src: string; alt: string; view: View; onViewChange: (update: (view: View) => View) => void; className?: string;
}) {
  const drag = useRef<{ x: number; y: number } | null>(null);
  return (
    <div
      className={cn("relative touch-none overflow-hidden select-none", view.scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in", className)}
      onWheel={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const at = { x: (e.clientX - box.left) / box.width - 0.5, y: (e.clientY - box.top) / box.height - 0.5 };
        const factor = Math.exp(-e.deltaY * 0.0015);
        onViewChange((v) => zoomBy(v, factor, at));
      }}
      onDoubleClick={() => onViewChange((v) => (v.scale > 1 ? FIT : zoomBy(v, 2.5)))}
      onPointerDown={(e) => {
        if (view.scale === 1 || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const box = e.currentTarget.getBoundingClientRect();
        const dx = (e.clientX - drag.current.x) / box.width;
        const dy = (e.clientY - drag.current.y) / box.height;
        drag.current = { x: e.clientX, y: e.clientY };
        onViewChange((v) => clamp({ ...v, x: v.x + dx, y: v.y + dy }));
      }}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} draggable={false} className="absolute inset-0 size-full object-contain"
        style={{ transform: `translate(${view.x * 100}%, ${view.y * 100}%) scale(${view.scale})` }} />
    </div>
  );
}
