import type { MetadataRoute } from "next";

import { LEGAL_PUBLISHED, PRIVACY_PATH, TERMS_PATH } from "@/lib/legal";
import { SITE_URL } from "@/lib/site-url";

/** The pages worth finding in search. Payment pages are left out. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/crear",
    ...(LEGAL_PUBLISHED ? [PRIVACY_PATH, TERMS_PATH] : []),
  ];
  return paths.map((path) => ({ url: new URL(path, SITE_URL).href }));
}
