"use client";

import {
  BookOpenTextIcon, FolderIcon, GlobeIcon, ImagesIcon, LayoutDashboardIcon, LogOutIcon, MenuIcon, PanelLeftIcon, SettingsIcon, ShirtIcon, SparklesIcon, UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SIDEBAR_COOKIE } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { signOut } from "@/server/actions/auth";
import { LogoMark } from "./logo";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboardIcon },
  { href: "/characters", label: "Characters", icon: UsersIcon },
  { href: "/universes", label: "Universes", icon: GlobeIcon },
  { href: "/studio", label: "Generation Studio", icon: SparklesIcon },
  { href: "/library", label: "Image Library", icon: ImagesIcon },
  { href: "/wardrobe", label: "Wardrobe", icon: ShirtIcon },
  { href: "/prompts", label: "Prompt Library", icon: BookOpenTextIcon },
  { href: "/collections", label: "Collections", icon: FolderIcon },
];

function NavLink({ href, label, icon: Icon, collapsed, onNavigate }: (typeof NAV)[number] & { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  const link = (
    <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} aria-label={collapsed ? label : undefined}
      className={cn("flex h-8 items-center gap-2.5 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        active && "bg-accent font-medium text-foreground", collapsed && "justify-center")}>
      <Icon className={cn("size-4 shrink-0", active && "text-identity")} aria-hidden />
      {!collapsed && label}
    </Link>
  );
  return collapsed ? <Tooltip><TooltipTrigger asChild>{link}</TooltipTrigger><TooltipContent side="right">{label}</TooltipContent></Tooltip> : link;
}

function NavContent({ name, collapsed, onNavigate }: { name: string; collapsed?: boolean; onNavigate?: () => void }) {
  return (
    <>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
        {NAV.map((item) => <NavLink key={item.href} {...item} collapsed={collapsed} onNavigate={onNavigate} />)}
      </nav>
      <div className="flex flex-col gap-0.5 border-t p-2">
        <NavLink href="/settings" label="Settings" icon={SettingsIcon} collapsed={collapsed} onNavigate={onNavigate} />
        <form action={signOut}>
          <button type="submit" aria-label="Sign out" title={collapsed ? "Sign out" : undefined}
            className={cn("flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground", collapsed && "justify-center")}>
            <LogOutIcon className="size-4 shrink-0" aria-hidden />
            {!collapsed && <span className="flex min-w-0 flex-1 items-baseline justify-between gap-2">Sign out <span className="truncate text-xs">{name}</span></span>}
          </button>
        </form>
      </div>
    </>
  );
}

export function Sidebar({ name, initialCollapsed }: { name: string; initialCollapsed: boolean }) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const toggle = () => {
    document.cookie = `${SIDEBAR_COOKIE}=${collapsed ? "" : "1"}; path=/; max-age=31536000; samesite=lax`;
    setCollapsed(!collapsed);
  };
  return (
    <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-sidebar transition-[width] duration-150 lg:flex", collapsed ? "w-13" : "w-56")}>
      <div className={cn("flex h-13 items-center gap-2 px-3", collapsed && "justify-center px-0")}>
        {!collapsed && <Link href="/" className="flex flex-1 items-center gap-2 font-semibold tracking-tight"><LogoMark className="size-5" /> Charalogue</Link>}
        <Button variant="ghost" size="icon-sm" onClick={toggle} aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}><PanelLeftIcon /></Button>
      </div>
      <NavContent name={name} collapsed={collapsed} />
    </aside>
  );
}

export function MobileNav({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex h-13 items-center gap-2 border-b bg-background px-3 lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild><Button variant="ghost" size="icon-lg" aria-label="Open navigation"><MenuIcon /></Button></SheetTrigger>
        <SheetContent side="left" className="w-64 gap-0 bg-sidebar">
          <SheetTitle className="flex h-13 items-center gap-2 px-4"><LogoMark className="size-5" /> Charalogue</SheetTitle>
          <SheetDescription className="sr-only">Main navigation</SheetDescription>
          <NavContent name={name} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight"><LogoMark className="size-5" /> Charalogue</Link>
    </header>
  );
}
