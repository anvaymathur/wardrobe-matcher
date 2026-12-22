# Wardrobe Matcher

You have wide creative freedom here. Design, UX, copy, architecture, libraries, refactors and new ideas are your call. Existing patterns are a starting point, not a rule. Make the decision and build it.

Ask first only when something would:

- **Cost money:** paid services or plans, buying credits, turning on auto top-up, or raising the AI usage limits in `src/lib/ai/models.ts`. The target is $0/month.
- **Be dangerous:** deleting or overwriting real user data, exposing secrets, weakening sign-in or the per-user data checks, or rewriting pushed git history.

Good to know:

- You can commit, merge and push to `main` yourself, no need to ask. Run `npm run check` first: pushing deploys to production, and the build runs `scripts/migrate-turso.mjs` against the live database. New tables or columns in the Prisma schema need a matching statement there.
- This Next.js version differs from older ones. Its docs are in `node_modules/next/dist/docs/` when you need them.
- `npm run check` runs types, lint and tests together. `npm run demo` runs the app with sample data and no Google sign-in.
