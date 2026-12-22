/** Remember a setting for a year (browser only). */
export function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

/** Read a setting back (browser only). */
export function readCookie(name: string): string | undefined {
  const found = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  return found && decodeURIComponent(found.slice(name.length + 1));
}

/** The browser's cookies in the shape the server reads them. */
export const cookieJar = {
  get(name: string) {
    const value = readCookie(name);
    return value === undefined ? undefined : { value };
  },
};
