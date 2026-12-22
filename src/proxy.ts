import NextAuth from "next-auth";
import authConfig from "@/auth.config";

const { auth } = NextAuth(authConfig);

// Everything needs a session except signing in and two routes that check for
// themselves: Blob (its upload-completed webhook arrives without a cookie) and
// widgets (the private token in the address is the key).
const PUBLIC = ["/signin", "/api/auth", "/api/blob", "/api/widget"];

export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  if (req.auth || PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return;

  // A fetch can't do anything useful with the sign-in page.
  if (pathname.startsWith("/api/")) {
    return new Response("Please sign in again.", { status: 401 });
  }
  const url = new URL("/signin", req.nextUrl);
  if (pathname !== "/") url.searchParams.set("next", pathname + search);
  return Response.redirect(url);
});

export const config = {
  // Skip Next internals, the PWA manifest, the service worker and images.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|uploads|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)).*)",
  ],
};
