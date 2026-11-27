import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

/**
 * /robots.txt: crawl everything, and here is the sitemap. The signed-in portal
 * pages are kept out of Google with a noindex tag (portal/(app)/layout.tsx),
 * not a Disallow here: Google has to be able to fetch a page to see noindex.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
