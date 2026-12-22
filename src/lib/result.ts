import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/currentUser";
import { UserError } from "@/lib/validate";

export { UserError };

/** Actions return failures instead of throwing: Next replaces thrown messages
 * with a generic one in production, and the UI needs to say what went wrong.
 * `retry` marks a fault on our side, where the same change may work later. */
export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string; retry?: true };

/**
 * Run a change for the signed-in user. Pages are refreshed on success
 * unless `refresh` is false: a delete leaves that to the browser, or the page of the
 * thing just deleted would flash "not found" before moving on. Expected
 * problems (`UserError`) are shown as written; anything else is logged and
 * replaced with `fallback`, so internals never reach the browser.
 */
export async function change<T>(
  fallback: string,
  task: (userId: string) => Promise<T>,
  { refresh = true }: { refresh?: boolean } = {},
): Promise<ActionResult<T>> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, error: "Please sign in again." };
  try {
    const data = await task(userId);
    if (refresh) revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (err) {
    if (err instanceof UserError) return { ok: false, error: err.message };
    console.error(fallback, err);
    return { ok: false, error: `${fallback}. Please try again.`, retry: true };
  }
}
