/**
 * Renders the installable-app icons into `public/icons/` from the logo's own
 * geometry, so they can never drift from the brand mark.
 *
 *   node scripts/generate-pwa-icons.mjs
 *
 * Two families:
 * - `icon-<size>.png` — the arcs on a rounded navy tile, for the launcher.
 * - `maskable-<size>.png` — full-bleed navy with the arcs inside the central
 *   safe zone (80%), so Android can crop it to any shape without clipping.
 *
 * Static files rather than generated routes: the service worker precaches
 * them, and they cost nothing to serve.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { ImageResponse } from "next/og.js";
import { createElement as h } from "react";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = await readFile(join(root, "components/brand/logo-paths.ts"), "utf8");

const read = (name) => {
  const match = new RegExp(`export const ${name} = "([^"]+)"`).exec(source);
  if (!match) throw new Error(`${name} not found in logo-paths.ts`);
  return match[1];
};

const ARC_RED = read("ARC_RED");
const ARC_NAVY = read("ARC_NAVY");
const MARK_VIEWBOX = read("MARK_VIEWBOX");
const NAVY = "#071f6b";
const RED = "#e12027";

/** The mark's aspect: 488 × 511 in the source artboard. */
const MARK_RATIO = 488 / 511;

function icon(size, { maskable }) {
  // The share of the tile the mark's height takes up. Maskable icons must keep
  // everything inside the central 80% circle, so they sit smaller.
  const markHeight = Math.round(size * (maskable ? 0.5 : 0.64));
  const markWidth = Math.round(markHeight * MARK_RATIO);

  return new ImageResponse(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: maskable ? NAVY : "transparent",
        },
      },
      h(
        "div",
        {
          style: {
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: `radial-gradient(circle at 30% 25%, #12318f, ${NAVY} 70%)`,
            borderRadius: maskable ? 0 : Math.round(size * 0.22),
          },
        },
        h(
          "svg",
          {
            width: markWidth,
            height: markHeight,
            viewBox: MARK_VIEWBOX,
            // Optical centring: the arcs open toward the lower right, so their
            // visual weight sits up and to the left of their bounding box.
            style: { marginLeft: Math.round(size * 0.13), marginTop: Math.round(size * 0.07) },
          },
          h("path", { fill: "#ffffff", fillRule: "evenodd", d: ARC_NAVY }),
          h("path", { fill: RED, fillRule: "evenodd", d: ARC_RED }),
        ),
      ),
    ),
    { width: size, height: size },
  );
}

const out = join(root, "public/icons");
await mkdir(out, { recursive: true });

for (const size of [192, 512]) {
  for (const maskable of [false, true]) {
    const name = `${maskable ? "maskable" : "icon"}-${size}.png`;
    const bytes = Buffer.from(await icon(size, { maskable }).arrayBuffer());
    await writeFile(join(out, name), bytes);
    console.log(`wrote public/icons/${name} (${bytes.length} bytes)`);
  }
}
