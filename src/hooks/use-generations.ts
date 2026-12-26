"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import type { GenerationHistory } from "@/server/repositories/generation";

const KEY = ["images", "generations"];

/** Recent jobs, polled only while one is running. */
export function useGenerations() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: KEY,
    queryFn: async ({ signal }): Promise<GenerationHistory> => {
      const response = await fetch("/api/generations", { signal });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error ?? "Something went wrong.");
      return body;
    },
    refetchInterval: ({ state }) => (state.data?.jobs.some((j) => j.status === "running") ? 2000 : false),
  });

  // New images exist once a job settles, so every other gallery is out of date.
  const running = query.data?.jobs.filter((j) => j.status === "running").length ?? 0;
  const before = useRef(0);
  useEffect(() => {
    if (running < before.current) {
      void queryClient.invalidateQueries({ queryKey: ["images"], predicate: (q) => q.queryKey[1] !== KEY[1] });
    }
    before.current = running;
  }, [running, queryClient]);
  return query;
}
