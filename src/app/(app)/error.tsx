"use client";

import { TriangleAlertIcon } from "lucide-react";
import { useEffect } from "react";
import { EmptyState } from "@/components/common/layout";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <EmptyState icon={TriangleAlertIcon} title="This page didn't load" description="Your work is safe. Check your connection, then try again.">
      <Button onClick={() => retry()}>Try again</Button>
    </EmptyState>
  );
}
