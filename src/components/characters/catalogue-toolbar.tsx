"use client";

import { HeartIcon, LayoutGridIcon, ListIcon } from "lucide-react";
import { useState } from "react";
import { FilterSelect, SearchInput } from "@/components/common/controls";
import type { Option } from "@/components/common/form";
import { Button } from "@/components/ui/button";
import { useFilters } from "@/hooks/use-filters";
import { CHARACTER_STATUS, labelOptions } from "@/lib/domain";
import { cn } from "@/lib/utils";

export function CatalogueToolbar({ universes, tags }: { universes: Option[]; tags: string[] }) {
  const { get, set, clear, pending } = useFilters();
  const [resetKey, setResetKey] = useState(0);
  const list = get("view") === "list";
  const filtered = ["q", "universe", "status", "tag", "favorite"].some((k) => get(k));
  return (
    <div className={cn("mb-5 flex flex-wrap items-center gap-2 transition-opacity", pending && "opacity-60")} aria-busy={pending}>
      <SearchInput key={resetKey} initial={get("q")} placeholder="Search name, description, tags" onSearch={(q) => set({ q })} />
      {universes.length > 0 && <FilterSelect label="Universe" value={get("universe")} onChange={(v) => set({ universe: v })} allLabel="All universes" options={universes} />}
      <FilterSelect label="Status" value={get("status")} onChange={(v) => set({ status: v })} allLabel="All active" options={labelOptions(CHARACTER_STATUS)} />
      {tags.length > 0 && <FilterSelect label="Tag" value={get("tag")} onChange={(v) => set({ tag: v })} allLabel="Any tag" options={tags.map((t) => ({ value: t, label: t }))} />}
      <Button variant="outline" size="icon" aria-label="Favorites only" aria-pressed={!!get("favorite")} onClick={() => set({ favorite: get("favorite") ? null : "1" })}
        className={cn(get("favorite") && "border-foreground/40")}><HeartIcon className={cn(get("favorite") && "fill-current")} /></Button>
      {filtered && <Button variant="ghost" onClick={() => { clear(); setResetKey((k) => k + 1); }}>Clear</Button>}
      <div className="ml-auto flex items-center gap-2">
        <FilterSelect label="Sort" value={get("sort") || "updated"} onChange={(v) => set({ sort: v === "updated" ? null : v })}
          options={[{ value: "updated", label: "Last updated" }, { value: "created", label: "Date created" }, { value: "name", label: "Name" }]} />
        <div className="flex rounded-lg border p-0.5">
          <Button variant="ghost" size="icon-sm" aria-label="Grid view" aria-pressed={!list} className={cn(!list && "bg-accent")} onClick={() => set({ view: null })}><LayoutGridIcon /></Button>
          <Button variant="ghost" size="icon-sm" aria-label="List view" aria-pressed={list} className={cn(list && "bg-accent")} onClick={() => set({ view: "list" })}><ListIcon /></Button>
        </div>
      </div>
    </div>
  );
}
