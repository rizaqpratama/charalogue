"use client";

import { ChevronDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useImageActions } from "@/hooks/use-images";
import { APPROVAL_STATUS, APPROVAL_STATUSES } from "@/lib/domain";
import type { LibraryImage } from "@/lib/images/types";

const VERB = { canonical: "Promote to canonical", approved: "Approve", unreviewed: "Return to unreviewed", rejected: "Reject" };

/** Review decisions for one or many images. The only route to canonical status in the interface. */
export function StatusMenu({ images, onDone, size = "default", className }: {
  images: LibraryImage[]; onDone?: () => void; size?: "default" | "sm"; className?: string;
}) {
  const { setStatus, pending } = useImageActions();
  const single = images.length === 1 ? images[0].approval_status : null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size={size} disabled={pending || !images.length} className={className}
          aria-label={single ? `Review status: ${APPROVAL_STATUS[single]}` : "Set review status"}>
          {single ? APPROVAL_STATUS[single] : "Set status"} <ChevronDownIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        {APPROVAL_STATUSES.filter((s) => s !== single).map((status) => (
          <DropdownMenuItem key={status} onSelect={() => void setStatus(images, status, onDone)}>{VERB[status]}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
