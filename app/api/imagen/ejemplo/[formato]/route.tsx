import { NextResponse } from "next/server";

import { EJEMPLO } from "@/lib/ejemplos";
import { SOCIAL_FORMATS, isSocialFormat } from "@/lib/social-images";
import { SITE_URL } from "@/lib/site-url";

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
  return socialImageResponse(
    // The QR opens the example page on the production site.
    linkSocialData(EJEMPLO, SITE_URL.origin),
    formato,
    "public, max-age=86400",
  );
}
