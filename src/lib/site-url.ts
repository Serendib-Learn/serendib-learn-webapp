/**
 * The site's public address, with no trailing slash: used for canonical and
 * share-image links, robots.txt and the sitemap. Set NEXT_PUBLIC_SITE_URL
 * wherever the site is served from somewhere else.
 */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.serendiblearn.com"
).replace(/\/+$/, "");
