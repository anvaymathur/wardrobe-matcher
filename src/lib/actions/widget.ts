"use server";

import { prisma } from "@/lib/prisma";
import { change, type ActionResult } from "@/lib/result";
import { createWidgetToken } from "@/lib/widget";

/** Make a private widget link. Any earlier one stops working. */
export async function makeWidgetLink(): Promise<ActionResult<{ token: string }>> {
  return change("Couldn't make the link", async (userId) => ({ token: await createWidgetToken(userId) }));
}

export async function turnOffWidgetLink(): Promise<ActionResult> {
  return change("Couldn't turn the link off", async (userId) => {
    await prisma.widgetLink.deleteMany({ where: { userId } });
    return null;
  });
}
