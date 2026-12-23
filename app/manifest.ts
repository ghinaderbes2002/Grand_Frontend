import type { MetadataRoute } from "next";

import { defaultLocale, getDirection } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/**
 * The installable app's identity: name, icons, colours, and the shortcuts a
 * long-press on the home-screen icon offers.
 *
 * Single-locale by necessity: a manifest has one name and one direction, and
 * Arabic is the default, so it describes the Arabic entry point. The site
 * itself still switches language normally once open.
 *
 * The PNG icons under `public/icons/` are generated from the logo's geometry by
 * `scripts/generate-pwa-icons.mjs`; the `maskable` ones keep the mark inside
 * the safe zone, so Android can crop them to a circle or a squircle.
 */
export default function manifest(): MetadataRoute.Manifest {
  const dict = getDictionary(defaultLocale);
  const base = `/${defaultLocale}`;

  return {
    id: base,
    name: dict.common.appName,
    short_name: dict.common.appName,
    description: dict.home.subtitle,
    lang: defaultLocale,
    dir: getDirection(defaultLocale),
    start_url: base,
    // The whole origin, so the English pages stay inside the app window too.
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#061750",
    theme_color: "#071f6b",
    categories: ["shopping", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
    shortcuts: [
      {
        name: dict.shop.title,
        url: `${base}/shop`,
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: dict.nav.categories,
        url: `${base}/categories`,
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: dict.nav.faq,
        url: `${base}/faq`,
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
