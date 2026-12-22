import { beforeEach, describe, expect, it } from "vitest";
import { removeMatch, setMatch } from "@/lib/actions/pairings";
import { getMatchEditorData, getMatchMap, getPairingsForItem } from "@/lib/pairings";
import { prisma } from "@/lib/prisma";
import { USER_A, USER_B } from "./setup";

describe("matches", () => {
  beforeEach(async () => {
    await prisma.item.createMany({
      data: [
        { id: "top", name: "Tee", category: "TOP", subtype: "tee", userId: USER_A },
        { id: "bot", name: "Jeans", category: "BOTTOM", subtype: "jeans", userId: USER_A },
        { id: "top2", name: "Hoodie", category: "TOP", subtype: "hoodie", userId: USER_A },
        { id: "theirs", name: "Shorts", category: "BOTTOM", subtype: "shorts", userId: USER_B },
      ],
    });
  });

  it("stores a pair once whichever way round, updating its strength", async () => {
    await setMatch("top", "bot", 1);
    await setMatch("bot", "top", 2);
    expect(await prisma.pairing.findMany({ select: { tier: true } })).toEqual([{ tier: 2 }]);
    expect((await getPairingsForItem("top")).map((p) => p.item.id)).toEqual(["bot"]);
    expect((await getPairingsForItem("bot")).map((p) => p.item.id)).toEqual(["top"]);
    expect(await getMatchMap()).toEqual({ top: ["bot"], bot: ["top"] });
  });

  it("removes a pair whichever way round", async () => {
    await setMatch("top", "bot", 1);
    await removeMatch("bot", "top");
    expect(await prisma.pairing.count()).toBe(0);
  });

  it("refuses same-type pairs, other people's items and bad strengths", async () => {
    for (const [a, b, tier] of [["top", "top2", 1], ["top", "theirs", 1], ["top", "top", 1], ["top", "bot", 4]] as const) {
      expect((await setMatch(a, b, tier)).ok).toBe(false);
    }
    expect(await prisma.pairing.count()).toBe(0);
  });

  it("offers every item of another type, marking the matched ones", async () => {
    await setMatch("top", "bot", 2);
    const { others, matched } = await getMatchEditorData({ id: "top", category: "TOP" });
    expect(others.map((i) => i.id)).toEqual(["bot"]);
    expect(matched).toEqual({ bot: 2 });
  });
});
