import { cookies } from "next/headers";
import { MobileNav, Sidebar } from "@/components/app/sidebar";
import { SIDEBAR_COOKIE } from "@/lib/constants";
import { requireSession } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { db, user } = await requireSession();
  const [store, profile] = await Promise.all([
    cookies(), db.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
  ]);
  const name = profile.data?.display_name || user.email;
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <a href="#main" className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:m-2">Skip to content</a>
      <Sidebar name={name} initialCollapsed={store.get(SIDEBAR_COOKIE)?.value === "1"} />
      <MobileNav name={name} />
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[90rem]">{children}</div>
      </main>
    </div>
  );
}
