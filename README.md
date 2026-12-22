# Wardrobe Matcher

Keep track of your clothes, what goes with what, and what to wear this week. Built for phones; installs as an app from the browser.

- **Closet:** photos, search, filters, favorites, and collections (a smaller closet, like what you're packing).
- **Matches:** tap to pair items and set how strong the match is.
- **Outfits:** save combinations and drop them onto a day.
- **Week:** swipe between weeks, add notes, swap days, stop pieces repeating.
- **Stylist:** AI match and outfit ideas, and a chat that knows your closet and can shop with real links.

## Run it

```bash
npm install
npm run demo    # sample clothes, throwaway database, no Google setup
npm run dev     # your own .env (copy .env.example), then `npx prisma db push`
npm run check   # types, lint and tests together
```

`npm run demo` prints a line to paste into the browser console, which signs you in as the demo user.

## How it fits together

| Where | What |
| --- | --- |
| `src/proxy.ts` | Sends signed-out visitors to sign in |
| `src/lib/*.ts` | Reads. Every query is limited to `requireUserId()` |
| `src/lib/actions/` | Writes. Each goes through `change()`, which checks the user, refreshes pages and returns `{ ok, data \| error }` |
| `src/lib/ai/` | Stylist prompts, limits (`models.ts`) and safety rules (`guard.ts`) |
| `src/app/_components/ui/` | Shared look: colors are in `globals.css`, class recipes in `styles.ts` |
| `scripts/migrate-turso.mjs` | Applies schema changes to the live database during the Vercel build |

Next.js 16 · Prisma 7 on SQLite (local) and Turso (live) · Auth.js with Google · Vercel Blob · AI SDK 7.

Shuffle and the outfit builder are switched off in `src/lib/features.ts`; the code still works.
