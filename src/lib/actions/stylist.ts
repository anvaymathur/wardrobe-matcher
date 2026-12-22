"use server";

import { generateText } from "ai";
import { consumeAiQuota, friendlyAiError, runAi } from "@/lib/ai/guard";
import { describePhotosWith, type PhotoDescription } from "@/lib/ai/describePhotos";
import { planWeekWith, type EmptyDay } from "@/lib/ai/planWeek";
import { connected, requireStylist } from "@/lib/ai/provider";
import { suggestMatchesFor, type MatchSuggestion } from "@/lib/ai/suggestMatches";
import { suggestOutfitsFor, type OutfitSuggestion } from "@/lib/ai/suggestOutfits";
import { createThread, deleteThread } from "@/lib/chat";
import { requireUserId } from "@/lib/currentUser";
import { cleanText } from "@/lib/validate";
import { getItems } from "@/lib/items";
import { getPlansForRange, getWeekBlocks } from "@/lib/planner";
import { change, UserError, type ActionResult } from "@/lib/result";
import type { ItemSummary } from "@/lib/types";
import { isValidKey, weekStartKey } from "@/lib/weekDates";

// Each of these spends one of the user's daily requests, so they only run when
// asked for, never on page load.

export async function suggestMatches(itemId: string): Promise<ActionResult<MatchSuggestion[]>> {
  return runAi(async () => {
    const userId = await requireUserId();
    const id = cleanText(itemId, 100);
    if (!id) throw new UserError("That item couldn't be found.");
    requireStylist();
    await consumeAiQuota(userId);
    return suggestMatchesFor(userId, id);
  });
}

/** Name and sort up to three photographed items; counts as one request. */
export async function describePhotos(photos: string[]): Promise<ActionResult<PhotoDescription[]>> {
  return runAi(async () => {
    const userId = await requireUserId();
    const list = Array.isArray(photos) ? photos.filter((p): p is string => typeof p === "string") : [];
    requireStylist();
    await consumeAiQuota(userId);
    return describePhotosWith(list);
  });
}

/** Outfit ideas, optionally around picked items and a short brief. */
export async function suggestOutfits(input: {
  brief?: string;
  weather?: string;
  anchorItemIds?: string[];
}): Promise<ActionResult<OutfitSuggestion[]>> {
  return runAi(async () => {
    const userId = await requireUserId();
    const anchorItemIds = Array.isArray(input?.anchorItemIds)
      ? input.anchorItemIds.filter((id): id is string => typeof id === "string").slice(0, 4)
      : [];
    requireStylist();
    await consumeAiQuota(userId);
    return suggestOutfitsFor(userId, { brief: cleanText(input?.brief, 200), weather: cleanText(input?.weather, 80), anchorItemIds });
  });
}

/** Called when the first message is sent, so opening the page and leaving
 * doesn't create an empty chat. */
export async function startChatThread(): Promise<ActionResult<{ id: string }>> {
  return runAi(async () => ({ id: await createThread(await requireUserId()) }));
}

export async function deleteChatThread(id: string): Promise<ActionResult> {
  return change("Couldn't delete the chat", async (userId) => {
    await deleteThread(userId, String(id));
    return null;
  }, { refresh: false });
}

export type FilledDay = { date: string; items: ItemSummary[]; reason: string };

/** Ideas for a week's empty days, with their items ready to show. Saves nothing. */
export async function planEmptyDays(input: { days: EmptyDay[]; wish?: string }): Promise<ActionResult<FilledDay[]>> {
  return runAi(async () => {
    const userId = await requireUserId();
    const days = (Array.isArray(input?.days) ? input.days : [])
      .filter((d) => isValidKey(d?.date))
      .slice(0, 7)
      .map((d) => ({ date: d.date, weather: cleanText(d.weather, 80) || undefined }));
    if (days.length === 0) throw new UserError("Every day already has a plan.");
    requireStylist();
    const week = weekStartKey(days[0].date);
    const [planned, onceOnly, items] = await Promise.all([getPlansForRange(week, 1), getWeekBlocks(week), getItems()]);
    const empty = days.filter((d) => weekStartKey(d.date) === week && !planned[d.date]?.items.length);
    if (empty.length === 0) throw new UserError("Every day already has a plan.");
    await consumeAiQuota(userId);
    const ideas = await planWeekWith(userId, { empty, planned, onceOnly, wish: cleanText(input.wish, 200) });
    const byId = new Map(items.map((i) => [i.id, i]));
    return ideas.map(({ date, itemIds, reason }) => ({ date, reason, items: itemIds.flatMap((id) => byId.get(id) ?? []) }));
  });
}

export type StylistCheckResult = { name: string; problem: string | null };

/** Send one tiny message to each connected AI service. Counts as one request. */
export async function checkStylist(): Promise<ActionResult<StylistCheckResult[]>> {
  return runAi(async () => {
    const userId = await requireUserId();
    requireStylist();
    await consumeAiQuota(userId);
    return Promise.all(
      connected().map(async ({ name, model }) => {
        try {
          await generateText({ model, prompt: "Reply with the word OK.", maxOutputTokens: 200, reasoning: "minimal", maxRetries: 0 });
          return { name, problem: null };
        } catch (err) {
          return { name, problem: friendlyAiError(err) };
        }
      }),
    );
  });
}
