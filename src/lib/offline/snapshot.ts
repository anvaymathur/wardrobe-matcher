import type { StylistUIMessage } from "@/lib/ai/stylistChat";

/** Everything one person has in the app, as kept on their phone for when there's
 * no connection. Lists are in the order they were made. */
export type Snapshot = {
  userId: string;
  email: string | null;
  items: LocalItem[];
  pairings: { itemAId: string; itemBId: string; tier: number }[];
  outfits: { id: string; name: string; notes: string | null; createdAt: string; itemIds: string[] }[];
  collections: { id: string; name: string; createdAt: string; itemIds: string[] }[];
  plans: { date: string; note: string | null; itemIds: string[] }[];
  /** "Don't repeat this week" marks. */
  blocks: { week: string; itemId: string }[];
  /** Recent stylist chats, to read back. */
  threads: { id: string; title: string; updatedAt: string; messages: StylistUIMessage[] }[];
};

export type LocalItem = {
  id: string;
  name: string;
  category: string;
  subtype: string;
  color: string | null;
  notes: string | null;
  sourceUrl: string | null;
  imagePath: string | null;
  favorite: boolean;
  away: string | null;
  createdAt: string;
};
