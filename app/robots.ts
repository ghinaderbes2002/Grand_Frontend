import type { MetadataRoute } from "next";

/**
 * Rendered per request: `SITE_URL` is only known at run time, and a prerendered
 * file would freeze the localhost fallback into the Docker image.
 */
export const dynamic = "force-dynamic";

/**
 * Only the storefront is worth crawling. Everything else needs a session, so a
 * crawler would get a redirect to the login page at best.
 */
export default function robots(): MetadataRoute.Robots {
  const base = process.env.SITE_URL ?? "http://localhost:3001";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/*/admin", "/*/account", "/*/cart", "/*/checkout", "/*/orders"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
