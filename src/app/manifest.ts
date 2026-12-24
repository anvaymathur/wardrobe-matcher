import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wardrobe Matcher",
    short_name: "Wardrobe",
    description: "Keep track of your clothes, what goes with what, and what to wear this week.",
    start_url: "/",
    display: "standalone",
    background_color: "#14172e",
    theme_color: "#14172e",
    shortcuts: [
      { name: "Today's outfit", url: "/week/today" },
      { name: "Add an item", url: "/items/new" },
      { name: "Ask the stylist", url: "/assistant/new" },
    ],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
