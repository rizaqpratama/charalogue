"use client";

import { ImagesIcon } from "lucide-react";
import Link from "next/link";
import { AssetImage } from "@/components/common/asset-image";
import { LockBadge, StatusBadge } from "@/components/common/badges";
import { FavoriteButton } from "@/components/common/controls";
import { formatDate, plural } from "@/lib/utils";
import { setCharacterFavorite } from "@/server/actions/characters";
import type { CatalogueCharacter } from "@/server/repositories/characters";
import { CharacterMenu } from "./character-menu";

const universeLabel = (names: string[]) => (names.length > 1 ? `${names[0]} +${names.length - 1}` : names[0]);

export function CharacterCard({ character: c }: { character: CatalogueCharacter }) {
  return (
    <article className="group relative flex min-w-0 flex-col">
      <div className="relative overflow-hidden rounded-lg">
        <AssetImage src={c.cover_url} alt="" className="aspect-[3/4] w-full object-cover transition-opacity group-hover:opacity-90" />
        {c.is_locked && <LockBadge version={c.identity_version_number} className="absolute top-2 left-2" />}
      </div>
      <div className="flex items-start gap-1 pt-2">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">
            {/* The stretched link makes the whole card clickable while keeping one tab stop. */}
            <Link href={`/characters/${c.id}`} className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring">{c.name}</Link>
          </h3>
          {c.short_description && <p className="line-clamp-2 text-sm text-muted-foreground">{c.short_description}</p>}
        </div>
        <div className="relative z-10 -mr-1 flex">
          <FavoriteButton name={c.name} value={c.is_favorite} action={(v) => setCharacterFavorite(c.id, v)} />
          <CharacterMenu character={c} />
        </div>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
        <StatusBadge status={c.status} />
        <span className="flex items-center gap-1" title={plural(c.image_count, "image")}><ImagesIcon className="size-3.5" aria-hidden />{c.image_count}<span className="sr-only"> images</span></span>
        {c.universe_names.length > 0 && <span className="truncate" title={c.universe_names.join(", ")}>{universeLabel(c.universe_names)}</span>}
      </div>
    </article>
  );
}

export function CharacterRow({ character: c }: { character: CatalogueCharacter }) {
  return (
    <li className="relative flex items-center gap-3 border-b py-2 last:border-b-0 hover:bg-accent/40 sm:gap-4">
      <AssetImage src={c.cover_url} alt="" className="h-16 w-12 shrink-0 rounded-md object-cover" />
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-2 font-medium">
          <Link href={`/characters/${c.id}`} className="truncate after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring">{c.name}</Link>
          {c.is_locked && <LockBadge version={c.identity_version_number} />}
        </h3>
        <p className="truncate text-sm text-muted-foreground">{c.short_description}</p>
      </div>
      <span className="hidden w-36 truncate text-sm text-muted-foreground lg:block">{universeLabel(c.universe_names)}</span>
      <span className="hidden w-32 md:block"><StatusBadge status={c.status} /></span>
      <span className="hidden w-20 text-sm text-muted-foreground md:block">{plural(c.image_count, "image")}</span>
      <span className="hidden w-28 text-sm text-muted-foreground lg:block">{formatDate(c.updated_at)}</span>
      <div className="relative z-10 flex">
        <FavoriteButton name={c.name} value={c.is_favorite} action={(v) => setCharacterFavorite(c.id, v)} />
        <CharacterMenu character={c} />
      </div>
    </li>
  );
}
