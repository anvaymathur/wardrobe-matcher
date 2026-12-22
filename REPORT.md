# Work report

Newest first. Each entry says what changed, what I decided and why, and what's left.

## 22 December 2026, second session

### Needs your attention

1. **Turn the stylist on.** Make a free key at [aistudio.google.com](https://aistudio.google.com) (no card) and add it in Vercel → Settings → Environment Variables as `GOOGLE_GENERATIVE_AI_API_KEY`, then redeploy. Optional backup: a [console.groq.com](https://console.groq.com) key as `GROQ_API_KEY`. Until then it says it isn't set up. **No real AI reply has been tested yet**, because there's no key on this computer.
2. **Tell the other people who use the app** that the stylist sends their messages, item details and photos to Google, who may review them. The app now says so too, and photos can be turned off in Settings.

### Decisions

| Situation | Decision | Why |
| --- | --- | --- |
| Shopping search ran through Vercel's paid search. Google's own search isn't in Gemini's free tier. | The stylist picks what to look for, and the app builds searches on Google Shopping, eBay and Poshmark. | Free, never runs out, and the AI can't make up a product or a link. The trade-off: you see shop results, not hand-picked products. |
| Gemini or Groq? Both are free and neither needs a card. | Gemini first, Groq takes over if Gemini fails. | Groq's free plan allows 100 requests a day and 8,000 tokens a minute, which a big closet with photos would hit quickly. It's kinder on privacy, though: Groq says it doesn't train on what you send. |
| Which Gemini model? | `gemini-3.5-flash-lite` instead of 3.1. | Also free, newer, and Google retires 3.1 in May 2027. |
| Vercel AI Gateway could still have been a third option. | Removed it completely. | It needs a card, so it was the only way the stylist could ever have cost money. |
