import { createCollection, deleteCollection, updateCollection } from "@/lib/actions/collections";
import { createItem, deleteItem, setAway, setFavorite, updateItem } from "@/lib/actions/items";
import { createOutfit, deleteOutfit, planOutfit, updateOutfit } from "@/lib/actions/outfits";
import { removeMatch, setMatch } from "@/lib/actions/pairings";
import { clearPlan, savePlan, setWeekBlock } from "@/lib/actions/planner";
import { deleteChatThread } from "@/lib/actions/stylist";
import { getCurrentUserId } from "@/lib/currentUser";
import type { ChangeName, Changes } from "@/lib/offline/changes";
import { readSnapshot } from "@/lib/offline/readSnapshot";
import type { ActionResult } from "@/lib/result";

const MAX_CHANGES = 50;

const RUN: { [N in ChangeName]: (...args: Changes[N]) => Promise<ActionResult<unknown>> } = {
  createItem, updateItem, deleteItem, setFavorite, setAway,
  setMatch, removeMatch,
  createOutfit, updateOutfit, deleteOutfit, planOutfit,
  createCollection, updateCollection, deleteCollection,
  savePlan, clearPlan, setWeekBlock,
  deleteChatThread,
};

const noStore = { headers: { "Cache-Control": "no-store" } };
const signedOut = () => new Response("Please sign in again.", { status: 401 });

/** Everything the signed-in person has, for their phone to keep. */
export async function GET(): Promise<Response> {
  const userId = await getCurrentUserId();
  const snapshot = userId && (await readSnapshot(userId));
  return snapshot ? Response.json(snapshot, noStore) : signedOut();
}

/** `error` means the change was refused and shouldn't be sent again. */
export type SyncResult = { id: string; error?: string };

/**
 * Changes made without a connection, in order. The actions check the user and
 * every value themselves, just as when a page calls them. Stops at a fault on
 * our side, so the rest are sent again later and nothing runs out of order.
 */
export async function POST(request: Request): Promise<Response> {
  const userId = await getCurrentUserId();
  if (!userId) return signedOut();
  const body = (await request.json().catch(() => null)) as { userId?: unknown; changes?: unknown } | null;
  if (!Array.isArray(body?.changes)) return new Response("Nothing to save.", { status: 400 });
  // Someone else may have signed in on this phone since.
  if (body.userId !== userId) return new Response("These changes belong to another account.", { status: 409 });

  const results: SyncResult[] = [];
  for (const change of body.changes.slice(0, MAX_CHANGES) as { id?: unknown; name?: unknown; args?: unknown }[]) {
    const id = String(change?.id);
    const name = String(change?.name);
    if (!Object.hasOwn(RUN, name) || !Array.isArray(change.args)) {
      results.push({ id, error: "That change wasn't understood." });
      continue;
    }
    const run = RUN[name as ChangeName] as (...args: unknown[]) => Promise<ActionResult<unknown>>;
    const result = await run(...change.args);
    if (!result.ok && result.retry) break;
    results.push(result.ok ? { id } : { id, error: result.error });
  }
  return Response.json(results, noStore);
}
