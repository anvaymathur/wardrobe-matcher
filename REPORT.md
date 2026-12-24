# Work report

What changed, what I decided and why, and what's left. Newest first.

## 24 December 2026, redesign

A new look for every screen, and pages that open as soon as you tap.

### Speed

Measured with `npm run speed` on a simulated slow connection, old and new versions in turn, twice each.

| | Before | Now |
| --- | --- | --- |
| Tapping a tab, until the page shows | about 390 ms | about 45 ms |
| Opening the closet | 1.2 s | 0.9 s |
| Opening the week | 1.8 s | 1.0 s |
| Opening outfits | 1.75 s | 0.6 s |
| Fonts to download | 69 KB | 19 KB |
| Code to download | about 200 KB | about 175 KB |

A second round, the same day, compared with the redesign as it was after the first. The computer was less busy, so these can't be set against the table above.

| | After round one | Now |
| --- | --- | --- |
| Opening the closet, week or outfits again, server 300 ms away | 350 to 390 ms | 55 to 110 ms |
| First visit: week | 0.7 s | 0.4 s |
| First visit: an item | 0.7 s | 0.4 s |
| First visit: sign-in, new chat | 0.7 to 0.8 s | 0.4 s |
| First visit: closet | 0.6 to 0.7 s | 0.55 s |
| First visit: outfits | 0.6 s | 0.6 s |

- **Opening the app no longer waits for the server.** The closet, week and outfits open from the phone's copy, and anything new appears a moment later.
- **A tap shows the next page even if nothing was loaded ahead.** Before, tabs could wait behind every item link on the page. Those links no longer load ahead, so the server also gets far fewer requests.
- **Photos already on the phone aren't asked for again.**
- **Styles come inside the page,** which saves a first visit one trip. Each page from the server is about 25 KB bigger for it.

### The new design

- **Day tickets.** Dry cleaners tag clothes with paper tickets, one color per weekday, and now so does the app. A day has the same color everywhere: filled in when it's planned, an outline when it's empty, punched once it's over. The tab you're on is marked in today's color.
- **Today and tomorrow open the app**, above your closet.
- **The whole week fits on one phone screen.** On a computer it's seven columns. Swap, wash, save and clear are behind the ⋯ on each day.
- **Outfits are laid out as you'd wear them:** top above bottom, jacket beside, shoes at the foot.
- **Items without a photo are drawn** in the color you typed, instead of a plain tile.
- **Add item is always in the middle of the tab bar.** Settings moved to the gear on the closet page.
- **Theme can follow your phone.** Settings has Auto, Light and Dark.

### Decisions

| Situation | Decision | Why |
| --- | --- | --- |
| Every tap waited for the server, though the phone already has a copy of everything. | Show the page from the phone's copy, then swap in the server's. | Nothing else came close. The server still has the last word, so a change made on another device shows a moment later. |
| Someone could start typing in the copy and lose it in the swap. | Its buttons and fields don't respond until the real page arrives. Links do. | A short wait is better than lost typing. |
| The app had a blue accent and a copper one. | Neither. Navy ink, and color only for days and clothes. | Your photos are the colorful part, and a color now always means something. |
| Anyone who never chose a theme got dark. | They now get whatever their phone is set to. | It's what people expect. If you miss dark, choose it in Settings. |
| The closet showed two items across. | Three, with taller pictures. | You see more at once, and clothes are taller than they are wide. |
| Opening from the phone's copy could show a closet after the sign-in has ended. | It only happens for 14 days after the server last confirmed who's signed in (sign-ins last 30). Reaching the sign-in page or signing out stops it at once. | The phone already showed the same copy offline, so nothing new is exposed, and the next person to sign in never sees it. The offline check tests this. |
| After an update, the first opening shows the version before it. | Accept that, and keep the older version's files for one more round. | The new version is fetched in the background and used from the next opening. |
| "Sending 1 change…" would flash after every tap on a page opened this way. | It only shows if sending takes more than 2 seconds. | Most changes are sent before you'd finish reading it. |
| A slow server could hold up opening the app for 6 seconds before the phone's copy was used. | 3 seconds. | The copy is good enough to start with. |

### Workflow

- `npm run speed` is new.
- The offline check could fail by chance when the computer was busy, because making the sample data froze it. Fixed.
- It also now checks that a tap shows the page before the server answers, that a page opened from the phone's copy catches up with other devices, and what happens when a session ends or someone else signs in.

## 22 December 2026, offline

The whole app now works without a connection, apart from the stylist.

### Needs your attention

1. **Open the app once with a connection**, then try it in airplane mode. Settings → Offline says how many items and photos are ready. I tested this in Chrome on this computer, not on a phone.
2. **Use it from your home screen.** iPhones clear a website's saved data after about a week without a visit, but leave home screen apps alone.

### How it works

- Your phone keeps a copy of your clothes, photos, outfits, plans, collections and recent chats.
- With no connection, every page opens from that copy. You can add items with photos, edit, match, wash, plan, swap days and delete. A line at the top says how many changes are waiting.
- When you're back, they're sent in order. If one can't be saved, say because you deleted the item on another device, it tells you which and why.
- These still need a connection: the stylist, shop links, sharing a picture, making widget links, downloading your data and signing out.

### Decisions

| Situation | Decision | Why |
| --- | --- | --- |
| Offline could take over the whole app, or only step in when needed. | With a connection, pages work exactly as before. The phone's copy takes over when there isn't one. | Much less could go wrong for everyday use. Both draw the same screens, so they look the same. |
| A dropped connection can hide whether a change was saved. | Every change can be sent twice without harm. | Nothing is lost, and nothing is added twice. |
| The same thing changed on two devices. | The last one sent wins. | Usual for apps like this, and simple to predict. |
| A photo that keeps failing to upload could block everything behind it. | After three tries the item is saved without it, and you're told. | One bad photo shouldn't hold up the rest. |
| Your clothes are now stored on the phone. | Signing out removes them, and warns you first if changes are still waiting. | Someone else may use the phone next. |
| Reminders like "plan tomorrow". | Dropped. | You said they're not needed. |

### Workflow

- `npm run offline` drives a real browser with the server switched off: all pages, adding an item with a photo, planning, swapping, then reconnecting. It's part of `npm run ship` and of the checks on GitHub.
- Tests run every change on both the phone's copy and the server, and fail if they disagree or if a page has no offline version.

## 22 December 2026, second session

Everything here is live, and there's nothing to pay for.

### Needs your attention

1. **Turn the stylist on.** Make a free key at [aistudio.google.com](https://aistudio.google.com) (no card) and add it in Vercel → Settings → Environment Variables as `GOOGLE_GENERATIVE_AI_API_KEY`, then redeploy. For a backup, add your [Groq](https://console.groq.com) key as `GROQ_API_KEY`. Then open Settings in the app and press **Check** under Stylist. No real AI answer has been tested yet, because there's no key on this computer.
2. **Tell the other people who use the app** that the stylist sends their messages, item details and photos to Google, who may review them. The app says so too, and photos can be switched off in Settings.
3. **Check who's using it.** Google's and Groq's terms both say 18 or older and not for consumer use, and Google's free tier can't serve people in the EU, UK or Switzerland.
4. **Try the widget on your phone** (Settings → Home screen widget and calendar). I checked the pictures and the calendar file, but not inside Scriptable, an Android widget app or a real calendar.
5. **Try one photo upload** on the live site, including "Add several photos". Uploads need Vercel's storage key, which isn't on this computer.
6. **Your local `dev.db` is behind.** Copy it somewhere safe, then run `npx prisma db push`. Or use `npm run demo`, which doesn't need it.

### New

- **Phone widgets:** today's outfit on an iPhone or Android home screen, tomorrow's from 8pm. There's also a calendar feed, and shortcuts when you hold the app's icon.
- **Adding clothes faster:** add up to 30 photos at once, have the stylist name them, or start from a shop link.
- **In the wash / Stored away:** on each item, as a swipe, or for a whole day from the Week page. The stylist won't suggest wearing them.
- **Weather** on the Week page and when planning a day. Turn it on in Settings.
- **Ideas for empty days:** outfits for the rest of the week that you review before saving. It uses the forecast and your "don't repeat" choices.
- **What you wear:** most worn, and what you've left out. The chart icon in the closet opens it.
- **Packing list** for any collection, **sharing an outfit** as a picture, and **downloading all your data**.
- **Shopping** in the stylist chat now opens real searches on Google Shopping, eBay and Poshmark.

### Decisions

| Situation | Decision | Why |
| --- | --- | --- |
| Shopping search was a paid Vercel feature, and Google's own search isn't in Gemini's free tier. | The stylist picks what to look for and the app builds the shop searches. | Free, never runs out, and the AI can't invent a product or link. The trade-off: you get shop results, not hand-picked products. |
| Gemini or Groq? Both are free. | Gemini first; Groq takes over if Gemini fails. | Groq allows 100 requests a day and 8,000 tokens a minute, too tight for a big closet with photos. Groq is better on privacy, though: it says it doesn't train on what you send. |
| Which Gemini model? | `gemini-3.5-flash-lite`, not 3.1. | Also free, newer, and Google retires 3.1 in May 2027. |
| Vercel AI Gateway could have stayed as a third option. | Removed. | It needs a card, so it was the only way the stylist could ever cost money. |
| Websites can't make real phone widgets. | One private link that gives a picture, used by free widget apps, plus a calendar feed. | A real widget needs an app in the App Store, which costs $99 a year. |
| Widgets can't sign in. | A long random link that shows only planned outfits and notes. It's off until you make one, and you can turn it off. | The database keeps only a scrambled copy, so the link can't be leaked from there. |
| Weather needs a location. | Off until you turn it on. Rounded to about 10 km and kept on your phone. | Our server never sees it; only the free forecast service, Open-Meteo, does. |
| You once said outfits shouldn't be picked automatically. | "Ideas for empty days" only runs when tapped, and saves nothing until you confirm. | Keeps you in charge. |
| Many shops block automated visits. | The app doesn't try to get around that. It says so and lets you add the item by hand. | Getting around it would break their rules. In my tests the big shops refused, so expect this to work only some of the time. |

### Workflow

- `npm run ship` runs every check, opens all pages of a real build, pushes, waits for Vercel, then tests the live site. It stops before pushing if anything fails.
- `npm run demo` signs you in by itself, and a stand-in for Gemini lets the stylist screens work with no key.
- A new test fails if the live database script and the schema ever disagree. That mistake would have broken the live site while passing everything else.
- GitHub runs the same checks on every push.
- `AGENTS.md` explains all of this to the next agent, and asks it to keep this report.

### Still to do

- Test shop links against more shops, and suggest a screenshot when one refuses.

## 22 December 2026, first session

The whole app was rewritten: new look, instant closet filters, safer saving, and clearer screens throughout. There were no database changes.

- Fixed: "today" could be a day ahead, editing an outfit erased its notes, replacing a photo deleted the old one too early, and match strengths were labelled backwards.
- OpenCode Go is not used for the stylist: its terms only allow your own internal use, and this app serves other people. `OPENCODE_API_KEY` in `.env.local` is unused and can be deleted.
- There's a limit of 40 stylist requests a day each, and 200 across everyone.
- Shuffle is still switched off, and still works.
