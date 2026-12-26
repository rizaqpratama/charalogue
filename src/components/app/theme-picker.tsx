"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const THEMES = [["dark", "Dark"], ["light", "Light"], ["system", "Match system"]] as const;
const noop = () => () => {};

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return (
    <div role="radiogroup" aria-label="Theme" className="flex w-fit gap-1 rounded-lg border p-1">
      {THEMES.map(([value, label]) => {
        const checked = mounted && theme === value;
        return (
          <label key={value} className={cn("cursor-pointer rounded-md px-3 py-1 text-sm text-muted-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring", checked && "bg-accent text-foreground")}>
            <input type="radio" name="theme" value={value} checked={checked} onChange={() => setTheme(value)} className="sr-only" />
            {label}
          </label>
        );
      })}
    </div>
  );
}
