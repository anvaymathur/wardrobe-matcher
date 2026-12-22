/**
 * Stands in for Google's Gemini API in the demo and the smoke test, so the
 * stylist can be tried without a key, the network or any free quota. Loaded with
 * `node --import`; the app itself knows nothing about it. Answers follow the real
 * API's format, so the app's real request and response handling is what runs.
 */
const HOST = "generativelanguage.googleapis.com";
const realFetch = globalThis.fetch;

const textOf = (content) => (content?.parts ?? []).map((p) => p.text ?? "").join("\n");

/** Item aliases per type, read from the closet list in the prompt. */
function closet(prompt) {
  const byType = { TOP: [], BOTTOM: [], OUTERWEAR: [], SHOES: [] };
  for (const [, alias, type] of prompt.matchAll(/^\s*(i\d+) · (TOP|BOTTOM|OUTERWEAR|SHOES)\//gm)) byType[type].push(alias);
  return byType;
}

function structured(schema, prompt) {
  const c = closet(prompt.includes("Candidates:") ? prompt.slice(prompt.indexOf("Candidates:")) : prompt);
  const pick = (type, i) => c[type][i % c[type].length];
  const wanted = Object.keys(schema.properties ?? {});
  if (wanted.includes("suggestions")) {
    return { suggestions: Object.values(c).flat().slice(0, 3).map((item, i) => ({ item, strength: i + 1, reason: "Demo answer: the colors sit well together" })) };
  }
  if (wanted.includes("outfits")) {
    return { outfits: [0, 1].map((i) => ({ name: `Demo look ${i + 1}`, items: [pick("TOP", i), pick("BOTTOM", i), pick("SHOES", i)].filter(Boolean), reason: "Demo answer: simple and balanced" })) };
  }
  if (wanted.includes("days")) {
    const count = [...prompt.matchAll(/^\d+\. \w+day/gm)].length;
    return { days: Array.from({ length: count }, (_, i) => ({ day: i + 1, items: [pick("TOP", i), pick("BOTTOM", i), pick("SHOES", i)].filter(Boolean), reason: "Demo answer: easy to wear" })) };
  }
  const photos = Number(prompt.match(/(\d+) photo\(s\)/)?.[1] ?? 1);
  return { items: Array.from({ length: photos }, (_, i) => ({ name: `Demo shirt ${i + 1}`, category: "TOP", subtype: "t-shirt", color: "blue", notes: "soft cotton" })) };
}

function answer(body) {
  const last = body.contents.at(-1);
  const prompt = `${textOf(body.systemInstruction)}\n${body.contents.map(textOf).join("\n")}`;
  const schema = body.generationConfig?.responseSchema ?? body.generationConfig?.responseJsonSchema;
  if (schema) return [{ text: JSON.stringify(structured(schema, prompt)) }];
  const toolJustRan = last.parts.some((p) => p.functionResponse);
  if (toolJustRan || !body.tools) return [{ text: "This is a **demo answer**, not a real one:\n- Start with the first piece\n- Keep the rest simple" }];
  if (/\b(buy|find|shop)\b/i.test(textOf(last))) {
    return [{ functionCall: { name: "findInShops", args: { searches: [{ title: "Olive zip hoodie", query: "olive zip hoodie", maxPrice: 60, reason: "Demo answer: works with your jeans" }] } } }];
  }
  const c = closet(prompt);
  return [{ functionCall: { name: "showItems", args: { items: [c.TOP[0], c.BOTTOM[0]].filter(Boolean), caption: "Try these" } } }];
}

globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  if (url.hostname !== HOST) return realFetch(input, init);
  const parts = answer(JSON.parse(init.body));
  await new Promise((r) => setTimeout(r, 400)); // long enough to see "Thinking…"
  const reply = {
    candidates: [{ content: { role: "model", parts }, finishReason: "STOP", index: 0 }],
    usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10, totalTokenCount: 20 },
  };
  return url.pathname.includes(":streamGenerateContent")
    ? new Response(`data: ${JSON.stringify(reply)}\n\n`, { headers: { "Content-Type": "text/event-stream" } })
    : Response.json(reply);
};
