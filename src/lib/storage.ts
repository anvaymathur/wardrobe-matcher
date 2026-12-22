import { unlink } from "node:fs/promises";
import path from "node:path";
import { del } from "@vercel/blob";
import { prisma } from "@/lib/prisma";

/** Delete a photo that an item has stopped using. Call it after the database
 * change has succeeded: a leftover file is harmless, a missing photo isn't. */
export async function deleteUnusedImage(imagePath: string | null): Promise<void> {
  if (!imagePath) return;
  try {
    if (await prisma.item.count({ where: { imagePath } })) return;
    if (imagePath.startsWith("http")) {
      await del(imagePath);
    } else if (imagePath.startsWith("/uploads/")) {
      // Items from before Blob storage kept their photo in public/uploads.
      await unlink(path.join(process.cwd(), "public", "uploads", path.basename(imagePath)));
    }
  } catch (err) {
    console.warn("[storage] couldn't delete an unused photo", err);
  }
}
