import type { MetadataRoute } from "next";
import { features } from "@/lib/features";
import { siteUrl } from "@/lib/site-url";

/**
 * /sitemap.xml: the public pages Google should index, at their one canonical
 * address (https://www.…). Add a page here when you add one under
 * src/app/(public). The games are listed only while they are switched on
 * (src/lib/features.ts); while parked they 404, and a 404 in the sitemap is
 * what Search Console warns about.
 */
const pages = [
  "/",
  "/how-it-works",
  "/tutors",
  "/pricing",
  "/alphabet",
  "/portal/login",
  "/portal/signup",
  "/privacy",
  "/terms",
  "/refunds",
  ...(features.games ? ["/games", "/games/languages", "/games/heritage"] : []),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((path) => ({ url: `${siteUrl}${path === "/" ? "" : path}` }));
}
