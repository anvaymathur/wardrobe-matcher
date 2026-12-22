import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wardrobe Matcher",
    short_name: "Wardrobe",
    description: "Keep track of your clothes, what goes with what, and what to wear this week.",
    start_url: "/",
    display: "standalone",
    background_color: "#0f131a",
    theme_color: "#0f131a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
