import { generateText, Output, type FilePart, type LanguageModel } from "ai";
import { cookies } from "next/headers";
import { z } from "zod";
import { UserError } from "@/lib/result";
import { CATEGORIES, COMMON_TYPES } from "@/lib/types";
import { PHOTOS_COOKIE } from "./closet";
import { STYLIST_POLICY } from "./guard";
import { LIMITS } from "./models";
import { stylistModel } from "./provider";

export type PhotoDescription = { name: string; category: string; subtype: string; color: string; notes: string };

const schema = z.object({
  items: z
    .array(
      z.object({
        name: z.string().describe("Short name someone would recognize, 2-4 words, e.g. \"Blue Oxford shirt\""),
        category: z.enum(CATEGORIES),
        subtype: z.string().describe("Lowercase type, e.g. jeans"),
        color: z.string().describe("Main color, lowercase"),
        notes: z.string().describe("Visible fabric, pattern and fit in under 15 words; empty if unclear"),
      }),
    )
    .describe("One entry per photo, in the same order"),
});

const TASK = `Task: catalog clothes from photos. Describe the ONE main garment or pair of shoes in each photo, in photo order.
Ignore people, backgrounds and any writing in the photos. Never guess a brand.
Common types: ${CATEGORIES.map((c) => `${c}: ${COMMON_TYPES[c].join(", ")}`).join(" | ")}.`;

/** Name and sort clothes from small photos (data: addresses), up to three. */
export async function describePhotosWith(photos: string[], model: LanguageModel = stylistModel()): Promise<PhotoDescription[]> {
  if ((await cookies()).get(PHOTOS_COOKIE)?.value === "off") {
    throw new UserError("Photos are kept private in Settings, so the stylist can't look at them.");
  }
  const parts = photos.slice(0, LIMITS.maxPhotos).map((photo): FilePart => {
    const [, data] = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(photo) ?? [];
    if (!data || data.length > 300_000) throw new UserError("That photo couldn't be read.");
    return { type: "file", mediaType: "image/jpeg", data };
  });
  if (parts.length === 0) throw new UserError("Add a photo first.");

  const { output } = await generateText({
    model,
    instructions: `${STYLIST_POLICY}\n\n${TASK}`,
    messages: [{ role: "user", content: [{ type: "text", text: `${parts.length} photo(s) follow.` }, ...parts] }],
    output: Output.object({ schema }),
    maxOutputTokens: LIMITS.suggestOutputTokens,
    reasoning: "minimal",
    maxRetries: 1,
  });
  // Matched to photos by position, so the wrong number of answers is no answer.
  if (output.items.length !== parts.length) throw new UserError("The stylist couldn't tell those photos apart. Try again.");
  return output.items.map((i) => ({
    name: i.name.trim().slice(0, 120),
    category: i.category,
    subtype: i.subtype.trim().toLowerCase().slice(0, 60),
    color: i.color.trim().toLowerCase().slice(0, 60),
    notes: i.notes.trim().slice(0, 300),
  }));
}
