import type { MetadataRoute } from "next";
import { BRAND_BACKGROUND } from "@/lib/brand";

/** Web app manifest (ADR 0010): installable on phones, and the basis of the Android app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/home",
    name: "Lyra Pet",
    short_name: "Lyra Pet",
    description: "Pet care and grooming, together: bookings, pet profiles, rewards and an on-demand grooming marketplace.",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    background_color: BRAND_BACKGROUND,
    theme_color: BRAND_BACKGROUND,
    lang: "en-AU",
    dir: "ltr",
    categories: ["lifestyle", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      // White silhouette for Android notifications and themed icons (ADR 0013).
      { src: "/icons/monochrome-512.png", sizes: "512x512", type: "image/png", purpose: "monochrome" },
    ],
    shortcuts: [
      { name: "Book a groom", url: "/me/book", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "My bookings", url: "/me/bookings", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
