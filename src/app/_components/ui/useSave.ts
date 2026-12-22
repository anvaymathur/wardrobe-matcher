"use client";

import { useTransition } from "react";
import type { ActionResult } from "@/lib/result";
import { useToast } from "./Toast";

/** Run a server action: tracks `saving`, and shows a toast if it fails (or the
 * connection drops). `onError` is for rolling back an optimistic update. */
export function useSave() {
  const [saving, startTransition] = useTransition();
  const toast = useToast();

  function save<T>(
    action: () => Promise<ActionResult<T>>,
    { onSuccess, onError }: { onSuccess?: (data: T) => void; onError?: () => void } = {},
  ) {
    startTransition(async () => {
      let result: ActionResult<T>;
      try {
        result = await action();
      } catch (err) {
        console.error(err);
        result = { ok: false, error: "That didn't go through. Check your connection and try again." };
      }
      if (result.ok) {
        onSuccess?.(result.data);
      } else {
        onError?.();
        toast({ message: result.error, error: true });
      }
    });
  }
  return { save, saving };
}
