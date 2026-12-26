"use client";

import { CameraIcon, PencilIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AssetImage } from "@/components/common/asset-image";
import { LockBadge, StatusBadge } from "@/components/common/badges";
import { FavoriteButton } from "@/components/common/controls";
import { AssetPicker } from "@/components/images/asset-picker";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAction } from "@/hooks/use-action";
import type { Character } from "@/lib/domain";
import type { LibraryImage } from "@/lib/images/types";
import { cn } from "@/lib/utils";
import { setCharacterFavorite, setCharacterImage, setCharacterStatus } from "@/server/actions/characters";
import { CharacterMenu } from "./character-menu";

type Role = "cover" | "portrait";

export function ProfileHeader({ character: c, cover, portrait, universes, version }: {
  character: Character; cover: LibraryImage | null; portrait: LibraryImage | null; universes: { id: string; name: string }[]; version: number | null;
}) {
  const [picking, setPicking] = useState<Role | null>(null);
  const { run, pending } = useAction();
  const setImage = (role: Role, id: string | null) => run(() => setCharacterImage(c.id, role, id), { success: id ? `${role === "cover" ? "Cover" : "Portrait"} updated` : "Image removed" });
  const editable = c.status === "draft" || c.status === "in_development";

  return (
    <header className="mb-5">
      <div className="relative">
        <AssetImage src={cover?.full_url} alt={cover ? `Cover image of ${c.name}` : "Cover"} eager className={cn("w-full rounded-lg object-cover object-[center_25%]", cover ? "h-44 sm:h-64" : "h-28 sm:h-36")} />
        <ImageRoleMenu label="Change cover" hasImage={!!cover} disabled={pending} onChoose={() => setPicking("cover")} onClear={() => setImage("cover", null)} className="absolute top-3 right-3" />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:px-5">
        <div className="relative -mt-14 ml-3 w-28 shrink-0 sm:ml-0">
          <AssetImage src={portrait?.thumb_url} alt={portrait ? `Portrait of ${c.name}` : "Portrait"} eager className="aspect-[4/5] w-full rounded-lg object-cover ring-4 ring-background" />
          <ImageRoleMenu label="Change portrait" iconOnly hasImage={!!portrait} disabled={pending} onChoose={() => setPicking("portrait")} onClear={() => setImage("portrait", null)} className="absolute right-1.5 bottom-1.5" />
        </div>
        <div className="min-w-0 flex-1 sm:pt-4">
          <h1 className="text-2xl font-semibold tracking-tight">{c.name}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {editable ? (
              <DropdownMenu>
                <DropdownMenuTrigger aria-label="Change status" disabled={pending} className="rounded"><StatusBadge status={c.status} className="hover:text-foreground" /></DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem onSelect={() => run(() => setCharacterStatus(c.id, "draft"))}>Draft</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => run(() => setCharacterStatus(c.id, "in_development"))}>In Development</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : <StatusBadge status={c.status} />}
            {version && <LockBadge version={version} />}
            {c.occupation && <span>{c.occupation}</span>}
            {universes.map((u) => <Link key={u.id} href={`/universes/${u.id}`} className="underline-offset-3 hover:text-foreground hover:underline">{u.name}</Link>)}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <FavoriteButton name={c.name} value={c.is_favorite} action={(v) => setCharacterFavorite(c.id, v)} />
          <Button variant="outline" asChild><Link href={`/characters/${c.id}/edit`}><PencilIcon /> Edit profile</Link></Button>
          <CharacterMenu character={c} leaveOnDelete />
        </div>
      </div>
      <AssetPicker open={!!picking} onOpenChange={(open) => !open && setPicking(null)} characterId={c.id}
        title={picking === "portrait" ? "Choose a portrait" : "Choose a cover image"} onPick={([image]) => picking && setImage(picking, image.id)} />
    </header>
  );
}

function ImageRoleMenu({ label, iconOnly, hasImage, disabled, onChoose, onClear, className }: {
  label: string; iconOnly?: boolean; hasImage: boolean; disabled: boolean; onChoose: () => void; onClear: () => void; className: string;
}) {
  const content = <><CameraIcon />{!iconOnly && label}</>;
  const props = { variant: "secondary", size: iconOnly ? "icon-sm" : "sm", disabled, className, "aria-label": label } as const;
  if (!hasImage) return <Button {...props} onClick={onChoose}>{content}</Button>;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button {...props}>{content}</Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onChoose}>Choose another</DropdownMenuItem>
        <DropdownMenuItem onSelect={onClear}>Remove</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
