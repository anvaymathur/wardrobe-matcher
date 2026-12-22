import { describe, expect, it } from "vitest";
import { describePhotosWith } from "@/lib/ai/describePhotos";
import { jsonModel } from "./aiMock";
import { cookieStore } from "./setup";

const PHOTO = "data:image/jpeg;base64,/9j/4AAQ";
const tee = { name: " White Tee ", category: "TOP", subtype: "T-Shirt", color: "White", notes: "crew neck" };

describe("describing photos", () => {
  it("returns tidy details in photo order", async () => {
    const model = jsonModel({ items: [tee, { ...tee, name: "Jeans", category: "BOTTOM" }] });
    const result = await describePhotosWith([PHOTO, PHOTO], model);
    expect(result[0]).toEqual({ name: "White Tee", category: "TOP", subtype: "t-shirt", color: "white", notes: "crew neck" });
    expect(result[1].name).toBe("Jeans");
  });

  it("refuses a mismatched answer, bad data, and photos kept private", async () => {
    await expect(describePhotosWith([PHOTO, PHOTO], jsonModel({ items: [tee] }))).rejects.toThrow(/tell those photos apart/);
    const model = jsonModel({ items: [tee] });
    await expect(describePhotosWith(["https://evil.example/x.jpg"], model)).rejects.toThrow(/couldn't be read/);
    cookieStore.set("stylistPhotos", "off");
    await expect(describePhotosWith([PHOTO], model)).rejects.toThrow(/private/);
    expect(model.doGenerateCalls).toHaveLength(0);
  });
});
