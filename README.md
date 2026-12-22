# Wardrobe Matcher

Keep track of your clothes, what goes with what, and what to wear this week. Built for phones; installs as an app from the browser.

- **Closet:** photos, instant search, favorites, collections, and marking things as in the wash or stored. Add clothes one by one, many photos at once, or from a shop link.
- **Matches:** tap to pair items and set how strong the match is.
- **Outfits:** save combinations, drop them onto a day, share them as a picture.
- **Week:** swipe between weeks, add notes, swap days, stop pieces repeating, see the forecast, get ideas for empty days.
- **Stylist:** match and outfit ideas, naming clothes from photos, and a chat that knows your closet and finds what to shop for.
- **On your phone:** a home screen widget and a calendar feed with your planned outfits.
- **Offline:** everything except the stylist works without a connection. Changes are kept on the phone and sent later.
- **What you wear:** your most worn pieces, and what you've forgotten about.

## Run it

```bash
npm install
npm run demo    # sample clothes, no accounts or keys; then open localhost:3101
npm run dev     # your own .env (copy .env.example), then `npx prisma db push`
npm run check   # types, lint and tests together
npm run offline # use the built app in a browser with the server off
npm run ship    # check everything, push, and test the live site
```

## How it fits together

| Where | What |
| --- | --- |
| `src/proxy.ts` | Sends signed-out visitors to sign in |
| `src/lib/*.ts` | Reads. Every query is limited to `requireUserId()` |
| `src/lib/actions/` | Writes. Each goes through `change()`, which checks the user, refreshes pages and returns `{ ok, data \| error }` |
| `src/lib/offline/` | The phone's copy of the data, changes waiting to be sent, and sending them. `public/sw.js` opens the app without a connection |
| `src/lib/ai/` | Stylist prompts, limits (`models.ts`), safety rules (`guard.ts`) and the free AI services (`provider.ts`) |
| `src/lib/publicFetch.ts` | The only place that fetches an address someone typed; refuses private networks |
| `src/lib/widget.ts` | Private links for widgets and calendars |
| `src/app/_components/ui/` | Shared look: colors are in `globals.css`, class recipes in `styles.ts` |
| `scripts/migrate-turso.mjs` | Applies schema changes to the live database during the Vercel build |

Next.js 16 · Prisma 7 on SQLite (local) and Turso (live) · Auth.js with Google · Vercel Blob · AI SDK 7.

Shuffle and the outfit builder are switched off in `src/lib/features.ts`; the code still works.
