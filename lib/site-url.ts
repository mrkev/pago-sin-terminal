import { headers } from "next/headers";

/**
 * The site's production address, for metadata that isn't built per
 * request. Vercel sets this to the production domain.
 */
export const SITE_URL = new URL(
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000",
);

/**
 * The origin this request came in on, e.g. https://clabe.club, so links
 * in metadata point at the domain the page was opened on.
 */
export async function requestOrigin(): Promise<URL> {
  const h = await headers();
  // Proxies can list several values; the first is the client's.
  const first = (name: string) => h.get(name)?.split(",")[0].trim();
  const host = first("x-forwarded-host") ?? first("host");
  if (!host) return SITE_URL;
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  const proto = first("x-forwarded-proto") ?? (local ? "http" : "https");
  try {
    return new URL(`${proto}://${host}`);
  } catch {
    return SITE_URL;
  }
}
