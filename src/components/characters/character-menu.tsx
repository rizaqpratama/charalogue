"use client";

import { ArchiveIcon, ArchiveRestoreIcon, CopyIcon, EllipsisVerticalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/common/confirm";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAction } from "@/hooks/use-action";
import type { CharacterStatus } from "@/lib/domain";
import { plural } from "@/lib/utils";
import { deleteCharacter, duplicateCharacter, setCharacterArchived } from "@/server/actions/characters";

export function CharacterMenu({ character: c, leaveOnDelete }: {
  character: { id: string; name: string; status: CharacterStatus; image_count?: number }; leaveOnDelete?: boolean;
}) {
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const router = useRouter();
  const archived = c.status === "archived";

  const remove = async () => {
    const images = c.image_count === undefined ? "all of its images" : c.image_count ? plural(c.image_count, "image") : "its profile";
    const ok = await confirm({
      title: `Delete ${c.name}?`,
      description: `This permanently deletes the character, ${images}, and every identity version. Archive it instead if you might need it again.`,
      action: "Delete character",
    });
    if (ok) run(() => deleteCharacter(c.id), { success: `${c.name} deleted`, onSuccess: () => leaveOnDelete && router.push("/characters") });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" disabled={pending} aria-label={`Actions for ${c.name}`}><EllipsisVerticalIcon /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem asChild><Link href={`/characters/${c.id}/edit`}><PencilIcon /> Edit profile</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={() => run(() => duplicateCharacter(c.id), {
          success: "Duplicated without images or identity versions", onSuccess: ({ id }) => router.push(`/characters/${id}`),
        })}><CopyIcon /> Duplicate</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => run(() => setCharacterArchived(c.id, !archived), { success: archived ? `${c.name} restored` : `${c.name} archived` })}>
          {archived ? <ArchiveRestoreIcon /> : <ArchiveIcon />} {archived ? "Restore" : "Archive"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => void remove()}><Trash2Icon /> Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
