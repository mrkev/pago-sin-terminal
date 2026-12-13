import { ImageResponse } from "next/og";
import sharp from "sharp";

import { TIPO_CUENTA_LABEL, cuentaBankName, tipoCuenta } from "@/lib/cuenta";
import { PREVIEW_HEIGHT, PREVIEW_WIDTH, maskCuenta } from "@/lib/page-preview";
import type { PaymentLink } from "@/lib/payment-page";
import { asEstilo } from "@/lib/saved-page";

import { imageFonts } from "../imagen/fonts";
import { THEMES } from "../imagen/social-image";
import { TextMeasurer } from "./fit-text";
import { type PreviewData, PreviewImage, previewLayout } from "./preview-image";

/** Draws a link preview image: PNG, or JPEG when it has a photo. */
export async function previewImageResponse(
  data: PreviewData,
  cacheControl: string,
): Promise<Response> {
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

/** What a free link's preview shows. */
export function linkPreviewData(page: PaymentLink): PreviewData {
  return {
    ...cuentaFields(page.cuenta, page.banco),
    estilo: asEstilo(page.estilo),
    titulo: page.titulo,
    nombre: page.nombre,
  };
}

export function cuentaFields(cuenta: string, banco?: string) {
  const tipo = tipoCuenta(cuenta);
  return {
    cuenta: maskCuenta(cuenta),
    cuentaLabel: tipo ? TIPO_CUENTA_LABEL[tipo] : "Cuenta",
    bank: cuentaBankName(cuenta, banco),
  };
}
