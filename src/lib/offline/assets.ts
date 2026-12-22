/** The app files (code, styles, fonts) that a page, script or stylesheet refers
 * to, as addresses on this site. */
export function assetsIn(text: string, from: string): string[] {
  const found = new Set<string>();
  // Pages say "/_next/static/chunks/a.js"; scripts leave off the start.
  for (const [match] of text.matchAll(/static\/(?:chunks|media|css)\/[^"'\\\s()<>?]+?\.(?:js|css|woff2?)(?![\w.])/g)) found.add(`/_next/${match}`);
  if (from.endsWith(".css")) {
    for (const [, url] of text.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      if (url.startsWith("data:")) continue;
      const { origin, pathname } = new URL(url, new URL(from, "http://site"));
      if (origin === "http://site" && pathname.startsWith("/_next/static/")) found.add(pathname);
    }
  }
  return [...found];
}
