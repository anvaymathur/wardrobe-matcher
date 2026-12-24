# Wardrobe Matcher

You have wide creative freedom here. Design, UX, copy, architecture, libraries, refactors and new ideas are your call. Existing patterns are a starting point, not a rule. Make the decision, build it, and note it in `REPORT.md` with the situation and your reasoning.

Ask first only when something would:

- **Cost money:** paid services or plans, buying credits, adding a card, or raising the AI usage limits in `src/lib/ai/models.ts`. The target is $0/month.
- **Be dangerous:** deleting or overwriting real user data, exposing secrets, weakening sign-in or the per-user data checks, or rewriting pushed git history.

If something else needs the owner, write it in `REPORT.md` under "Needs your attention" and carry on around it.

## Workflow

| Command | What it does |
| --- | --- |
| `npm run demo` | The app with sample clothes. Open http://localhost:3101 to be signed in. The stylist answers from `scripts/fake-gemini.mjs`. |
| `npm run check` | Types, lint and tests, side by side |
| `npm run smoke` | Opens every page of the last `next build`, signed in and out |
| `npm run offline` | Uses the last `next build` in a real browser with the server switched off, then checks the changes arrive |
| `npm run speed` | Load times and page weight of the last `next build` on a slow connection. To compare two builds, run them one after the other, twice. |
| `npm run ship` | Everything above, then pushes `main`, waits for Vercel and tests the live site |

You can commit, merge and ship to `main` yourself, no need to ask. Use `npm run ship` rather than a bare `git push`: pushing goes live.

## Good to know

- New tables or columns in the Prisma schema need a matching statement in `scripts/migrate-turso.mjs`, which updates the live database during the build. `test/schema.test.ts` fails if they disagree.
- New pages go in the list in `scripts/smoke.mjs`. New `/api` routes are closed by `src/proxy.ts` unless listed there, and should check the user themselves too.
- Writes go through `change()` in `src/lib/result.ts`; reads are limited to `requireUserId()`.
- The whole app works offline (`src/lib/offline/`). A new page needs an entry in `_components/offline/LocalApp.tsx` and `scripts/offline.mjs`. A new write needs one in `offline/changes.ts`, `offline/saves.ts` and `api/sync/route.ts`, and must be safe to send twice. Screens save through `offline/saves.ts` and move between pages with `useNav()`, not `useRouter()`. `test/offline.test.ts` checks the phone and the server agree.
- `/`, `/week` and `/outfits` open from the phone's copy at once (`AT_ONCE` in `public/sw.js`), then catch up. So their screens must take in new props while open, not only their first ones.
- While the server makes a page, the same page is shown from the phone's copy (`Going` and `Preview` in `offline/Offline.tsx`), so a tap never waits. Link with `ui/Link`, which doesn't load pages ahead. Buttons in it do nothing until the real page arrives, a moment later.
- Design: one typeface, navy ink, no accent color. Color belongs to the clothes and to the weekday tickets: put `data-day={dayNumber(date)}` on anything about a day and use `bg-day text-ticket-ink`. Shared styles are in `_components/ui/styles.ts`.
- Offline is off in `next dev`. Use `npm run demo -- --built` after a build to try it by hand.
- This Next.js version differs from older ones. Its docs are in `node_modules/next/dist/docs/` when you need them.
