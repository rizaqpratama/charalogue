import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return <div role="status" aria-label="Loading" className="grid gap-3"><Skeleton className="h-5 w-40" /><Skeleton className="h-28 w-full max-w-2xl" /><Skeleton className="h-28 w-full max-w-2xl" /></div>;
}
