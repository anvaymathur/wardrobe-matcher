import { MockLanguageModelV4 } from "ai/test";
import { generateText } from "ai";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stylistConfigured, stylistModel, withBackup } from "@/lib/ai/provider";
import { shopSearch } from "@/lib/ai/shopping";
import { jsonModel } from "./aiMock";

const failing = () =>
  new MockLanguageModelV4({
    modelId: "main",
    doGenerate: async () => {
      throw Object.assign(new Error("quota"), { statusCode: 429 });
    },
  });

afterEach(() => vi.unstubAllEnvs());

describe("stylist models", () => {
  it("only uses the free Gemini and Groq keys", () => {
    vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "");
    vi.stubEnv("GROQ_API_KEY", "");
    expect(stylistConfigured()).toBe(false);
    expect(() => stylistModel()).toThrow(/isn't set up/);
    vi.stubEnv("GROQ_API_KEY", "test");
    expect(stylistModel()).toMatchObject({ modelId: "qwen/qwen3.8-27b" });
    vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "test");
    expect(stylistModel()).toMatchObject({ modelId: "gemini-3.5-flash-lite" });
  });

  it("switches to the backup when the main model fails, and stays there", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const main = failing();
    const backup = jsonModel("hi");
    const model = withBackup(main, backup);
    expect((await generateText({ model, prompt: "a" })).text).toBe('"hi"');
    await generateText({ model, prompt: "b" });
    expect(main.doGenerateCalls).toHaveLength(1);
    expect(backup.doGenerateCalls).toHaveLength(2);
  });

  it("reports the failure when both are out", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(generateText({ model: withBackup(failing(), failing()), prompt: "a", maxRetries: 0 })).rejects.toThrow("quota");
  });
});

describe("shop searches", () => {
  it("builds the addresses itself, whatever the words contain", () => {
    const result = shopSearch({ title: " Olive hoodie ", query: "men's olive hoodie & zip?x=1#", maxPrice: 59.5, reason: "Goes with your jeans" });
    expect(result?.title).toBe("Olive hoodie");
    const [google, ebay] = result!.links.map((l) => new URL(l.url));
    expect(google.host).toBe("www.google.com");
    expect(google.searchParams.get("q")).toBe("men's olive hoodie & zip?x=1# under $60");
    expect(ebay.searchParams.get("_udhi")).toBe("60");
    expect(shopSearch({ title: "x", query: "  ", reason: "" })).toBeNull();
  });
});
