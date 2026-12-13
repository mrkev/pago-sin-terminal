import { EJEMPLO_PATH } from "@/lib/ejemplos";
import { qrSvg } from "@/lib/qr-svg";
import { SITE_URL } from "@/lib/site-url";

/**
 * The example page's QR code, for the landing page: one small file
 * instead of the same image inlined (twice over, with React's payload)
 * everywhere it shows. Drawn at build time; scans to the production site.
 */
export const dynamic = "force-static";

export function GET() {
  return new Response(qrSvg(new URL(EJEMPLO_PATH, SITE_URL).href), {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
