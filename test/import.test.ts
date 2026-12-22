import { describe, expect, it } from "vitest";
import { guessType, readProductPage } from "@/lib/productPage";
import { isPublicAddress, publicFetch } from "@/lib/publicFetch";

describe("reading a shop page", () => {
  it("prefers the product data, and resolves the photo's address", () => {
    const html = `<title>Shop</title><meta property="og:title" content="Ignore me">
      <script type="application/ld+json">{bad json</script>
      <script type="application/ld+json">{"@graph":[{"@type":"BreadcrumbList"},{"@type":["Product"],"name":"Men&#39;s Olive Zip Hoodie","color":"Olive","image":[{"url":"/img/hoodie.jpg"}],"description":"<b>Heavy</b> cotton &amp; warm"}]}</script>`;
    expect(readProductPage(html, "https://shop.test/p/1")).toEqual({
      name: "Men's Olive Zip Hoodie", category: "TOP", subtype: "hoodie", color: "olive",
      notes: "Heavy cotton & warm", image: "https://shop.test/img/hoodie.jpg",
    });
  });

  it("falls back to the page's preview tags, trimming the shop's name", () => {
    const html = `<meta content='https://cdn.test/a.png' property='og:image'><meta property="og:title" content="Slim Selvedge Jeans in Dark Indigo | Denim Co">`;
    expect(readProductPage(html, "https://shop.test")).toMatchObject({
      name: "Slim Selvedge Jeans in Dark Indigo", category: "BOTTOM", subtype: "jeans", color: "dark indigo", image: "https://cdn.test/a.png",
    });
    expect(readProductPage("<p>nothing</p>", "https://shop.test")).toBeNull();
    expect(readProductPage("<title>Some Shop | Back soon</title>", "https://shop.test")).toBeNull();
  });

  it("guesses the type from the most telling word", () => {
    const type = (text: string) => Object.values(guessType(text));
    expect(type("Denim Jacket")).toEqual(["OUTERWEAR", "jacket"]);
    expect(type("Leather Dress Shoes")).toEqual(["SHOES", "dress shoes"]);
    expect(type("Oxford Shirt")).toEqual(["TOP", "dress shirt"]);
    expect(type("Oxford Cloth Button-Down")).toEqual(["TOP", "dress shirt"]);
    expect(type("Ceramic Mug")).toEqual([null, ""]);
  });
});

describe("fetching an address someone typed", () => {
  it("recognizes private and special addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.100.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "64:ff9b::a00:1", "2002:7f00:1::", "nope"]) {
      expect(isPublicAddress(ip), ip).toBe(false);
    }
    for (const ip of ["8.8.8.8", "151.101.1.1", "2606:4700::1111"]) expect(isPublicAddress(ip), ip).toBe(true);
  });

  it("refuses them however they're written, without connecting", async () => {
    for (const url of ["https://localhost/", "https://127.0.0.1/", "https://[::1]/", "https://2130706433/", "https://169.254.169.254/latest", "https://example.com:8443/", "file:///etc/passwd", "junk"]) {
      expect(await publicFetch(url, { accept: "*/*", maxBytes: 1000 }), url).toBeNull();
    }
  });
});
