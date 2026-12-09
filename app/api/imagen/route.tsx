import { ImageResponse } from "next/og";
import { type NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

import { drawableBrandingImage } from "@/lib/branding-image";
import {
  TIPO_CUENTA_LABEL,
  cuentaBankName,
  formatCuenta,
  tipoCuenta,
} from "@/lib/cuenta";
import { parsePaymentPage, paymentPagePath } from "@/lib/payment-page";
import { qrSvgDataUrl } from "@/lib/qr-svg";
import { asEstilo } from "@/lib/saved-page";
import {
  SOCIAL_FORMAT_INFO,
  isSocialFormat,
  socialImageFilename,
} from "@/lib/social-images";
import { SOCIALS, SOCIAL_INFO } from "@/lib/socials";
import { pageBySlug } from "@/lib/supabase/pages";

import { TextMeasurer } from "../og/fit-text";
import { imageFonts } from "./fonts";
import {
  THEMES,
  type SocialData,
  SocialImage,
  socialImageText,
  socialLayout,
} from "./social-image";

/**
 * An image of a payment page to post on social media, in one of the
 * formats (lib/social-images.ts): story, post, square or landscape.
 *
 *   /api/imagen?slug=<slug>&formato=…          a saved page
 *   /api/imagen?c=<cuenta>&t=…&n=…&formato=…   a free link (same params as /c/…)
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const origin = request.nextUrl.origin;
  const slug = params.get("slug");
  const formato = params.get("formato") ?? "historia";

  if (!isSocialFormat(formato)) return notFound();
  const data = slug
    ? await savedPageData(slug, origin)
    : linkData(params, origin);
  if (!data) return notFound();

  const fonts = await imageFonts(data.estilo, socialImageText(data));
  const layout = socialLayout(
    data,
    formato,
    new TextMeasurer(fonts, THEMES[data.estilo].font),
  );
  const { width, height } = SOCIAL_FORMAT_INFO[formato];
  const image = new ImageResponse(
    <SocialImage data={data} format={formato} layout={layout} />,
    { width, height, fonts },
  );

  // A photo makes a heavy PNG (megabytes for a story); JPEG is far lighter.
  const [type, body] = data.fondoUrl
    ? [
        "image/jpeg",
        await sharp(Buffer.from(await image.arrayBuffer()))
          .jpeg({ quality: 88, mozjpeg: true })
          .toBuffer(),
      ]
    : ["image/png", Buffer.from(await image.arrayBuffer())];
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `inline; filename="${socialImageFilename(formato, type)}"`,
      // Free links encode all their data, so the image never changes.
      // Saved pages can be edited at any time.
      "Cache-Control": slug
        ? "no-store"
        : "public, max-age=31536000, immutable",
    },
  });
}

function notFound() {
  return NextResponse.json({ error: "Página no encontrada" }, { status: 404 });
}

async function savedPageData(
  slug: string,
  origin: string,
): Promise<SocialData | null> {
  const page = await pageBySlug(slug);
  if (!page) return null;

  const link = `${origin}/${page.slug}`;
  const [logoUrl, fondoUrl] = await Promise.all([
    drawableBrandingImage(page.logo_path, "logo"),
    drawableBrandingImage(page.fondo_path, "fondo"),
  ]);
  return {
    ...cuentaFields(page.cuenta, page.banco ?? undefined),
    estilo: asEstilo(page.estilo),
    titulo: page.titulo || undefined,
    nombre: page.nombre,
    whatsapp: formatPhone(page.whatsapp),
    socials: SOCIALS.flatMap((s) =>
      page[s] ? [{ network: SOCIAL_INFO[s].label, handle: page[s] }] : [],
    ),
    logoUrl,
    fondoUrl,
    qrDataUrl: qrSvgDataUrl(link),
    linkText: stripProtocol(link),
  };
}

function linkData(params: URLSearchParams, origin: string): SocialData | null {
  const cuenta = params.get("c") ?? "";
  const result = parsePaymentPage(cuenta, Object.fromEntries(params));
  if (!result.success) return null;
  const page = result.data;

  const link = `${origin}${paymentPagePath(page)}`;
  return {
    ...cuentaFields(page.cuenta, page.banco),
    estilo: asEstilo(page.estilo),
    titulo: page.titulo,
    nombre: page.nombre,
    whatsapp: formatPhone(page.whatsapp),
    socials: [],
    qrDataUrl: qrSvgDataUrl(link),
  };
}

function cuentaFields(cuenta: string, banco?: string) {
  const tipo = tipoCuenta(cuenta);
  return {
    cuenta: formatCuenta(cuenta),
    cuentaLabel: tipo ? TIPO_CUENTA_LABEL[tipo] : "Cuenta",
    bank: cuentaBankName(cuenta, banco),
  };
}

/** E.g. "55 1234 5678", with no-break spaces so it stays on one line. */
function formatPhone(phone: string | null | undefined): string | undefined {
  return phone
    ? phone.replace(/^(\d{2})(\d{4})(\d{4})$/, "$1\u00a0$2\u00a0$3")
    : undefined;
}

function stripProtocol(url: string): string {
  return url.replace(/^https?:\/\//, "");
}
