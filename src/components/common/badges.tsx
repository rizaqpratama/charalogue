import { LockKeyholeIcon } from "lucide-react";
import { APPROVAL_STATUS, CHARACTER_STATUS, type ApprovalStatus, type CharacterStatus } from "@/lib/domain";
import { cn } from "@/lib/utils";

const base = "inline-flex h-5 w-fit shrink-0 items-center gap-1 rounded px-1.5 text-xs font-medium whitespace-nowrap";

export function StatusBadge({ status, className }: { status: CharacterStatus; className?: string }) {
  return (
    <span className={cn(base, "bg-secondary text-secondary-foreground",
      status === "draft" && "text-muted-foreground", status === "archived" && "bg-transparent text-muted-foreground ring-1 ring-border",
      status === "identity_locked" && "bg-identity/15 text-identity", className)}>
      {CHARACTER_STATUS[status]}
    </span>
  );
}

export function LockBadge({ version, className }: { version: number | null; className?: string }) {
  return (
    <span className={cn(base, "bg-identity font-mono text-identity-foreground", className)} title={`Identity locked to version ${version}`}>
      <LockKeyholeIcon className="size-3" aria-hidden />
      <span className="sr-only">Identity locked, version </span>v{version}
    </span>
  );
}

export function ApprovalBadge({ status, className }: { status: ApprovalStatus; className?: string }) {
  return (
    <span className={cn(base, {
      canonical: "bg-identity text-identity-foreground",
      approved: "bg-emerald-950/85 text-emerald-200",
      unreviewed: "bg-neutral-900/80 text-neutral-200",
      rejected: "bg-red-950/85 text-red-200",
    }[status], className)}>
      {APPROVAL_STATUS[status]}
    </span>
  );
}
