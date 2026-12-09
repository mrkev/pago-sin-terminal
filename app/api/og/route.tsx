import { ImageResponse } from "next/og";
import { type NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

import { drawableBrandingImage } from "@/lib/branding-image";
import { TIPO_CUENTA_LABEL, cuentaBankName, tipoCuenta } from "@/lib/cuenta";
import {
  PREVIEW_HEIGHT,
  PREVIEW_WIDTH,
  maskCuenta,
  savedPreviewVersion,
} from "@/lib/page-preview";
import { parsePaymentPage } from "@/lib/payment-page";
import { asEstilo } from "@/lib/saved-page";
import { pageBySlug } from "@/lib/supabase/pages";

import { imageFonts } from "../imagen/fonts";
import { THEMES } from "../imagen/social-image";
import { TextMeasurer } from "./fit-text";
import { type PreviewData, PreviewImage, previewLayout } from "./preview-image";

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
    : linkPreview(params);
  if (!preview) {
    return NextResponse.json(
      { error: "Página no encontrada" },
      { status: 404 },
    );
  }
  const { data, cacheable } = preview;

  // A URL whose data can't change is cached for good. A saved page's URL
  // names a version; if the page has changed since, don't cache.
  const cacheControl = cacheable
    ? "public, max-age=31536000, immutable"
    : "no-store";

  const text = [
    data.titulo,
    data.nombre,
    data.bank,
    data.cuentaLabel,
    data.cuenta,
    "Nombre Banco",
  ].join(" ");
  const fonts = await imageFonts(data.estilo, text);
  const layout = previewLayout(
    data,
    new TextMeasurer(fonts, THEMES[data.estilo].font),
  );
  const image = new ImageResponse(
    <PreviewImage data={data} layout={layout} />,
    {
      width: PREVIEW_WIDTH,
      height: PREVIEW_HEIGHT,
      fonts,
      headers: { "Cache-Control": cacheControl },
    },
  );
  if (!data.fondoUrl) return image;

  // A photo makes a heavy PNG, and WhatsApp drops previews over ~300 KB.
  const jpeg = await sharp(Buffer.from(await image.arrayBuffer()))
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": cacheControl },
  });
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

function linkPreview(params: URLSearchParams) {
  const cuenta = params.get("c") ?? "";
  const result = parsePaymentPage(cuenta, Object.fromEntries(params));
  if (!result.success) return null;
  const page = result.data;
  const data: PreviewData = {
    ...cuentaFields(page.cuenta, page.banco),
    estilo: asEstilo(page.estilo),
    titulo: page.titulo,
    nombre: page.nombre,
  };
  // Everything shown is in the URL, so the image never changes.
  return { data, cacheable: true };
}

function cuentaFields(cuenta: string, banco?: string) {
  const tipo = tipoCuenta(cuenta);
  return {
    cuenta: maskCuenta(cuenta),
    cuentaLabel: tipo ? TIPO_CUENTA_LABEL[tipo] : "Cuenta",
    bank: cuentaBankName(cuenta, banco),
  };
}
