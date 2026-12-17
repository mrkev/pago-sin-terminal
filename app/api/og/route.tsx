import { type NextRequest, NextResponse } from "next/server";

import { drawableBrandingImage } from "@/lib/branding-image";
import { savedPreviewVersion } from "@/lib/page-preview";
import { parsePaymentPage } from "@/lib/payment-page";
import { asEstilo } from "@/lib/saved-page";
import { linkDisabled, pageBySlug } from "@/lib/supabase/pages";

import type { PreviewData } from "./preview-image";
import { cuentaFields, linkPreviewData, previewImageResponse } from "./render";

/**
 * The link preview (Open Graph) image of a payment page.
 *
 *   /api/og?slug=<slug>&v=<version>     a saved page
 *   /api/og?c=<cuenta>&t=…&n=…&v=<n>    a free link (same params as /c/…)
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const slug = params.get("slug");

  const preview = slug
    ? await savedPagePreview(slug, params.get("v"))
    : await linkPreview(params);
  if (!preview) {
    return NextResponse.json(
      { error: "Página no encontrada" },
      { status: 404 },
    );
  }
  const { data, cacheable } = preview;

  // A URL whose data can't change is cached (a day, so a link taken down
  // later stops showing). A saved page's URL names a version; if the page
  // has changed since, don't cache.
  return previewImageResponse(
    data,
    cacheable ? "public, max-age=86400" : "no-store",
  );
}

async function savedPagePreview(slug: string, version: string | null) {
  const page = await pageBySlug(slug);
  if (!page) return null;
  const [logoUrl, fondoUrl] = await Promise.all([
    drawableBrandingImage(page.logo_path, "logo"),
    drawableBrandingImage(page.fondo_path, "fondo"),
  ]);
  const data: PreviewData = {
    ...cuentaFields(page.cuenta, page.banco ?? undefined),
    estilo: asEstilo(page.estilo),
    titulo: page.titulo || undefined,
    nombre: page.nombre,
    logoUrl,
    fondoUrl,
  };
  return { data, cacheable: version === savedPreviewVersion(page) };
}

async function linkPreview(params: URLSearchParams) {
  const cuenta = params.get("c") ?? "";
  const result = parsePaymentPage(cuenta, Object.fromEntries(params));
  if (!result.success || (await linkDisabled({ cuenta }))) return null;
  // Everything shown is in the URL, so the image never changes.
  return { data: linkPreviewData(result.data), cacheable: true };
}
