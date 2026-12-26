"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [["", "Overview"], ["/appearance", "Appearance"], ["/sheet", "Character Sheet"], ["/identity", "Identity"], ["/gallery", "Gallery"], ["/prompts", "Prompts"]];

export function ProfileTabs({ id }: { id: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Character sections" className="-mx-4 mb-6 overflow-x-auto border-b px-4 sm:mx-0 sm:px-0">
      <div className="flex w-max gap-5">
        {TABS.map(([path, label]) => {
          const href = `/characters/${id}${path}`;
          const active = pathname === href;
          return (
            <Link key={path} href={href} aria-current={active ? "page" : undefined}
              className={cn("-mb-px border-b-2 border-transparent py-2 text-sm text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2", active && "border-identity text-foreground")}>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
