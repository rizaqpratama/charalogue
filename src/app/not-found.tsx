import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-[70dvh] flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-xl font-semibold">Nothing here</h1>
      <p className="text-sm text-muted-foreground">This item was deleted, or the link is wrong.</p>
      <Button asChild><Link href="/">Go to overview</Link></Button>
    </main>
  );
}
