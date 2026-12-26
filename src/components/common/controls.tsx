"use client";

import { HeartIcon, SearchIcon } from "lucide-react";
import { useEffect, useOptimistic, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAction } from "@/hooks/use-action";
import type { ActionResult } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import type { Option } from "./form";

/** Reports changes 250 ms after typing stops. Remount with a new key to reset it. */
export function SearchInput({ initial = "", onSearch, placeholder, className }: {
  initial?: string; onSearch: (value: string) => void; placeholder: string; className?: string;
}) {
  const [value, setValue] = useState(initial);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className={cn("relative w-full sm:w-64", className)}>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        type="search" value={value} placeholder={placeholder} aria-label={placeholder} className="pl-8"
        onChange={(e) => {
          const next = e.target.value;
          setValue(next);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onSearch(next.trim()), 250);
        }}
      />
    </div>
  );
}

const ALL = "__all__";
export function FilterSelect({ label, value, onChange, options, allLabel, className }: {
  label: string; value: string; onChange: (value: string) => void; options: Option[]; allLabel?: string; className?: string;
}) {
  return (
    <Select value={value || (allLabel ? ALL : "")} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
      <SelectTrigger aria-label={label} className={cn("max-w-48", value && allLabel && "border-foreground/40", className)}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {allLabel && <SelectItem value={ALL}>{allLabel}</SelectItem>}
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export function FavoriteButton({ name, value, action, className }: {
  name: string; value: boolean; action: (value: boolean) => Promise<ActionResult>; className?: string;
}) {
  const [optimistic, setOptimistic] = useOptimistic(value);
  const { run } = useAction();
  return (
    <Button
      type="button" variant="ghost" size="icon-sm" className={className} aria-pressed={optimistic}
      aria-label={optimistic ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      onClick={() => run(() => {
        setOptimistic(!optimistic);
        return action(!optimistic);
      })}
    >
      <HeartIcon className={cn(optimistic && "fill-current")} />
    </Button>
  );
}
