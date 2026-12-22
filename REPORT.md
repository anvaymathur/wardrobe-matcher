# Rewrite report

22 December 2026. Everything is on the local `rewrite` branch. **Nothing has been pushed**, so the live site is unchanged.

## Needs you

1. **Put it live.** Merging into `main` and pushing deploys it. There are no database changes, so going back is just a revert.
2. **Turn on AI Gateway for the stylist** (Vercel → AI Gateway). Stay on the free monthly credit: buying credits ends the free allowance. No real AI reply has ever been tested, so check that `google/gemini-3.1-flash-lite` and the web search are covered. Until then the stylist shows a clear "isn't set up" message.
3. **Try one photo upload on the live site.** Uploads need Vercel's storage key, which isn't on this computer.
4. **Your local `dev.db` is behind** and `npm run dev` will fail on some pages until you run `npx prisma db push`. I left it alone because it has your items in it; copy the file first.

## Decisions I made for you

- **OpenCode Go is not used for the stylist.** I was wrong before: Go does have its own API, and I had only tested the pay-as-you-go one. But its terms limit it to your own internal use and "typical coding agent traffic", and this app serves other people. That risks your account, so the stylist stays on AI Gateway. `OPENCODE_API_KEY` in `.env.local` is unused; you can delete it.
- **Added a daily cap of 200 stylist requests across everyone**, on top of 40 each, so new sign-ups can't use up the free credit.
- **Shuffle is still off, and still works.** I switched it on to check it, then back off.
- **Closet cards no longer have Edit and Delete under each one.** They're on the item's page, and on a swipe if you set that in Settings.

## Bugs fixed

- "Today" came from the server's clock, so it could be a day ahead on a US evening.
- Editing an outfit erased its notes.
- Replacing a photo deleted the old one before the save had worked.
- Match strength labels were backwards: the best match said "Okay match".
- Changes that failed to save still looked saved. They now undo themselves and say why.
- Every closet filter tap waited on the server.
- Impossible dates like 31 February were accepted.

## What changed

- **Look:** new denim and copper theme in dark and light, real icons instead of emoji, larger tap targets.
- **Closet:** search and filters are instant. Collections moved into the title.
- **Adding items:** photo first, one-tap types, "Add and start another", and you can now remove a photo.
- **Item page:** shows when it was last planned and is next planned, and which outfits use it.
- **Outfits:** "Wear it on…" puts an outfit on a day. Names are optional.
- **Week:** same swiping. Clear has Undo, notes can stand alone, and "Save outfit" keeps you on the page.
- **Planning a day:** "Don't repeat this week" is a visible checkbox instead of a hidden long-press.
- **Photos** are resized for the screen, so pages load less data. This uses Vercel's free monthly allowance; if it runs out, originals load instead.
- **Code:** about 500 fewer lines in `src`. `npm run check` runs every check at once; `npm run demo` runs the app with sample clothes.

## Checked, and not checked

- Checked: types, lint, 70 tests, a production build, and the main screens in a browser at phone size with sample data, plus a few in light mode and at desktop size.
- Not checked: a real phone, Google sign-in, photo upload, real AI replies, and the live database.

## Worth doing next

- Bulk photo import, so filling a closet is quicker.
- Weather on the week page.
- Delete photos left behind when an upload works but the save doesn't.
