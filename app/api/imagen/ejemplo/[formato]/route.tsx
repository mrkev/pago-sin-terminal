import { NextResponse } from "next/server";

import { ejemploBranding } from "@/lib/ejemplo-branding";
import { EJEMPLO_PAGE, EJEMPLO_PATH } from "@/lib/ejemplos";
import { qrSvgDataUrl } from "@/lib/qr-svg";
import { SITE_URL } from "@/lib/site-url";
import { SOCIAL_FORMATS, isSocialFormat } from "@/lib/social-images";

import { linkSocialData, socialImageResponse } from "../../render";

/**
 * The example page's social images, for the landing page:
 * /api/imagen/ejemplo/<formato>. Drawn at build time, so the landing page
 * doesn't draw them on every visit.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return SOCIAL_FORMATS.map((formato) => ({ formato }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/imagen/ejemplo/[formato]">,
) {
  const { formato } = await params;
  if (!isSocialFormat(formato)) {
    return NextResponse.json({ error: "No existe" }, { status: 404 });
  }
  // Drawn like a saved page: the QR and the link go to the example's short
  // link on the production site.
  const link = new URL(EJEMPLO_PATH, SITE_URL);
  return socialImageResponse(
    {
      ...linkSocialData(EJEMPLO_PAGE, SITE_URL.origin),
      ...(await ejemploBranding()),
      qrDataUrl: qrSvgDataUrl(link.href),
      linkText: `${link.host}${link.pathname}`,
    },
    formato,
    "public, max-age=86400",
  );
}
