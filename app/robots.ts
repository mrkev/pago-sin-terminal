import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site-url";

/**
 * Crawl everything but the sign-in callback. Payment pages stay crawlable
 * on purpose: each says noindex, which only works if crawlers can read it,
 * and link preview bots (e.g. X's) obey robots.txt for pages and images.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/auth/" },
    sitemap: new URL("/sitemap.xml", SITE_URL).href,
  };
}
