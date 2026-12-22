import { getCurrentUserId } from "@/lib/currentUser";
import { outfitPicture } from "@/lib/outfitPicture";
import { getOutfit } from "@/lib/outfits";

/** A saved outfit as a picture to share. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUserId())) return new Response("Please sign in again.", { status: 401 });
  const outfit = await getOutfit((await params).id);
  if (!outfit) return new Response("That outfit no longer exists.", { status: 404 });
  return outfitPicture({ size: "large", light: true, title: outfit.name, items: outfit.items, note: null, origin: new URL(req.url).origin, cache: "private, no-store" });
}
