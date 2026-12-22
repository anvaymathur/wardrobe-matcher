import { lookup } from "node:dns";
import { request } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { brotliDecompressSync, gunzipSync, inflateSync } from "node:zlib";

// Fetches an address that a person typed in. Left unchecked, that would let them
// point our server at machines only it can reach (its own network, or the
// cloud's internal services), so every address is checked at the moment of
// connecting, on every redirect, and private ones are refused.

const PRIVATE = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) PRIVATE.addSubnet(net, bits, "ipv4");
const PUBLIC_V6 = new BlockList();
PUBLIC_V6.addSubnet("2000::", 3, "ipv6"); // all public IPv6 lives here…
for (const [net, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const) {
  PRIVATE.addSubnet(net, bits, "ipv6"); // …except these, which tunnel or are reserved
}

export function isPublicAddress(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return !PRIVATE.check(ip, "ipv4");
  if (version === 6) return PUBLIC_V6.check(ip, "ipv6") && !PRIVATE.check(ip, "ipv6");
  return false;
}

/** Look a name up, and hand back only addresses that are safe to connect to. */
const publicLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) {
      return callback(Object.assign(new Error("Refused a private address"), { code: "EPRIVATE" }), "", 4);
    }
    if (options.all) return (callback as (e: null, a: typeof addresses) => void)(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

export type Fetched = { url: string; type: string; body: Buffer };

const DECODE: Record<string, (b: Buffer, o: { maxOutputLength: number }) => Buffer> = {
  gzip: gunzipSync,
  br: brotliDecompressSync,
  deflate: inflateSync,
};

function get(url: URL, accept: string, maxBytes: number, signal: AbortSignal): Promise<{ status: number; location?: string; type: string; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      { lookup: publicLookup, signal, headers: { Accept: accept, "Accept-Encoding": "gzip, br", "Accept-Language": "en-US,en", "User-Agent": "Mozilla/5.0 (compatible; WardrobeMatcher/1.0)" } },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > maxBytes) req.destroy(new Error("Too large"));
          else chunks.push(chunk);
        });
        res.on("error", reject);
        res.on("end", () => {
          try {
            const raw = Buffer.concat(chunks);
            const decode = DECODE[res.headers["content-encoding"] ?? ""];
            resolve({
              status: res.statusCode ?? 0,
              location: res.headers.location,
              type: (res.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase(),
              body: decode ? decode(raw, { maxOutputLength: maxBytes * 4 }) : raw,
            });
          } catch (err) {
            reject(err);
          }
        });
      },
    );
    req.on("error", reject);
    req.end();
  });
}

/** GET a public https page or file. Null for anything that isn't a success. */
export async function publicFetch(address: string, { accept, maxBytes }: { accept: string; maxBytes: number }): Promise<Fetched | null> {
  const signal = AbortSignal.timeout(9000);
  let url: URL;
  try {
    url = new URL(address);
    if (url.protocol === "http:") url.protocol = "https:";
    for (let hop = 0; hop < 5; hop++) {
      // A bare IP skips the lookup above, and no shop uses one.
      if (url.protocol !== "https:" || (url.port && url.port !== "443") || isIP(url.hostname.replace(/^\[|\]$/g, ""))) return null;
      const res = await get(url, accept, maxBytes, signal);
      if (res.status >= 300 && res.status < 400 && res.location) {
        url = new URL(res.location, url);
        continue;
      }
      return res.status === 200 ? { url: url.toString(), type: res.type, body: res.body } : null;
    }
  } catch (err) {
    console.warn("[import]", err instanceof Error ? err.message : err);
  }
  return null;
}
