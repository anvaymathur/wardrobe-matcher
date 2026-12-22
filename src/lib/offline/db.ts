import type { Change } from "./changes";
import type { Snapshot } from "./snapshot";

export type Queued = Change & { id: string; at: string; /** Failed photo uploads. */ tries?: number };

/** What the phone keeps. `data` is as the server last had it; `outbox` is what
 * has been changed here since, in order. */
export type Saved = { data: Snapshot | null; fetchedAt: number; outbox: Queued[]; problems: string[] };

export const NOTHING: Saved = { data: null, fetchedAt: 0, outbox: [], problems: [] };

const STORE = "saved";
const KEY = "state";

const done = <T,>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

/** Opened for each use: iPhones drop connections held while in the background. */
async function open(): Promise<IDBDatabase> {
  const request = indexedDB.open("wardrobe", 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  return done(request);
}

/** Change what's saved, as one step, even with the app open twice. If `change`
 * throws, nothing is saved. */
export async function updateSaved(change: (saved: Saved) => Saved): Promise<Saved> {
  const db = await open();
  try {
    return await new Promise<Saved>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      const read = store.get(KEY);
      let next: Saved;
      let problem: unknown;
      read.onsuccess = () => {
        try {
          const before = (read.result as Saved | undefined) ?? NOTHING;
          next = change(before);
          if (next !== before) store.put(next, KEY);
        } catch (err) {
          problem = err;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(next);
      tx.onabort = () => reject(problem ?? tx.error ?? new Error("Couldn't save on this phone"));
    });
  } finally {
    db.close();
  }
}

export const readSaved = () => updateSaved((saved) => saved);
