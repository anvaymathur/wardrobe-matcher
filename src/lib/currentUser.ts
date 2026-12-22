import { cache } from "react";
import { auth } from "@/auth";

/** The signed-in user's id, or null. Read once per request. */
export const getCurrentUserId = cache(async (): Promise<string | null> => {
  const session = await auth();
  return session?.user?.id ?? null;
});

/** The signed-in user's id. Throws when signed out, so every query and action
 * that calls it is closed by default. */
export async function requireUserId(): Promise<string> {
  const id = await getCurrentUserId();
  if (!id) throw new Error("Not authenticated");
  return id;
}
