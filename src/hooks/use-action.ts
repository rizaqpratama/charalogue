"use client";

import { useQueryClient } from "@tanstack/react-query";
import { unstable_rethrow } from "next/navigation";
import { useCallback, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/action-result";

/** Runs a server action with pending state, toasts, and image cache refresh. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const queryClient = useQueryClient();

  const run = useCallback(
    <T,>(action: () => Promise<ActionResult<T>>, options: {
      success?: string;
      onSuccess?: (data: T) => void;
      onError?: (message: string) => void;
    } = {}) => {
      startTransition(async () => {
        let error: string;
        try {
          const result = await action();
          if (result.ok) {
            if (options.success) toast.success(options.success);
            options.onSuccess?.(result.data);
            void queryClient.invalidateQueries({ queryKey: ["images"] });
            return;
          }
          error = result.error;
        } catch (cause) {
          unstable_rethrow(cause);
          error = "We couldn't reach the server. Check your connection and try again.";
        }
        if (options.onError) options.onError(error);
        else toast.error(error);
      });
    },
    [queryClient],
  );

  return { run, pending };
}
