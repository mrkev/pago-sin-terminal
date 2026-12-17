import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { brandingUrl } from "@/lib/branding";
import {
  TIPO_CUENTA_LABEL,
  cuentaBankName,
  formatCuenta,
  tipoCuenta,
} from "@/lib/cuenta";
import { parsePaymentPage, paymentPagePath } from "@/lib/payment-page";
import { qrSvgDataUrl } from "@/lib/qr-svg";
import { requestOrigin } from "@/lib/site-url";
import { linkDisabled, pageBySlug } from "@/lib/supabase/pages";

import { PrintButton } from "./print-button";

export const metadata: Metadata = {
  title: "Letrero para imprimir",
  robots: { index: false, follow: false },
};

type Sign = {
  titulo?: string;
  nombre?: string;
  cuenta: string;
  banco?: string;
  logoUrl?: string;
  /** Where the QR goes. */
  url: string;
  /** A saved page's short link, to type in if the QR won't scan. */
  shortLink?: string;
};

/**
 * A printable sign for a page: logo, name, a big QR and the account
 * details. Sized to fit Carta and A4. `?slug=` for a saved page, or a free
 * link's params (`?c=<cuenta>&t=…`).
 */
export default async function LetreroPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sign = await loadSign(await searchParams);
  if (!sign) notFound();

  const tipo = tipoCuenta(sign.cuenta);
  const heading = sign.titulo || sign.nombre || "Datos de pago";
  const details = [
    ...(sign.nombre ? [{ label: "Nombre", value: sign.nombre }] : []),
    { label: "Banco", value: cuentaBankName(sign.cuenta, sign.banco) },
    {
      label: tipo ? TIPO_CUENTA_LABEL[tipo] : "Cuenta",
      value: formatCuenta(sign.cuenta),
      mono: true,
    },
  ];

  return (
    <div className="min-h-dvh bg-muted/60 py-8 print:bg-white print:py-0">
      {/* Prints on one page; the sheet below fits Carta and A4 inside it.
          White behind it, whatever the site's theme: the theme sets
          color-scheme inline on <html>, and Chrome paints the page margins
          in that scheme's color, hence !important. */}
      <style>
        {
          "@page { margin: 0.5in; } @media print { :root { color-scheme: light !important; } html, body { background: white; } }"
        }
      </style>
      <div className="mx-auto mb-6 flex max-w-[7.25in] flex-wrap items-center justify-between gap-3 px-4 print:hidden">
        <p className="text-sm text-muted-foreground">
          Tamaño carta. Para un PDF, elige «Guardar como PDF» al imprimir.
        </p>
        <PrintButton saved={sign.shortLink !== undefined} />
      </div>

      {/* Colors print exactly, so the black label shows even with the
          browser's "background graphics" option off. */}
      <main className="mx-auto flex h-[10in] w-[7.25in] flex-col items-center bg-white px-[0.5in] py-[0.45in] text-center text-neutral-950 shadow-xl [print-color-adjust:exact] print:shadow-none">
        {sign.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- user upload, already resized
          <img
            src={sign.logoUrl}
            alt=""
            className="mb-[0.2in] max-h-[1.1in] max-w-[3in] object-contain"
          />
        )}
        <h1
          className={
            heading.length > 24
              ? "text-[30pt] leading-tight font-bold text-balance"
              : "text-[44pt] leading-tight font-bold text-balance"
          }
        >
          {heading}
        </h1>
        <p className="mt-[0.15in] rounded-full bg-neutral-950 px-[0.25in] py-[0.06in] text-[14pt] font-semibold tracking-wide text-white uppercase">
          Paga por transferencia
        </p>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URL */}
          <img
            src={qrSvgDataUrl(sign.url)}
            alt="Código QR"
            className="aspect-square h-full max-h-[4.4in] min-h-[2.5in]"
          />
          <p className="text-[14pt] font-medium">
            Escanea con la cámara de tu celular
          </p>
        </div>

        <dl className="mt-[0.2in] grid w-full grid-cols-[auto_1fr] gap-x-[0.3in] gap-y-[0.08in] rounded-2xl border-2 border-neutral-950 px-[0.35in] py-[0.2in] text-left text-[13pt]">
          {details.map(({ label, value, mono }) => (
            <div key={label} className="contents">
              <dt className="font-semibold">{label}</dt>
              <dd
                className={
                  mono ? "font-mono font-bold tracking-wide break-all" : ""
                }
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {sign.shortLink && (
          <p className="mt-[0.12in] text-[12pt]">
            O entra a <strong>{sign.shortLink}</strong>
          </p>
        )}
        <p className="mt-[0.12in] text-[9pt] text-neutral-500">
          Hecho con CLABE.club
        </p>
      </main>
    </div>
  );
}

async function loadSign(
  params: Record<string, string | string[] | undefined>,
): Promise<Sign | null> {
  const origin = await requestOrigin();
  const slug = typeof params.slug === "string" ? params.slug : undefined;

  if (slug) {
    const page = await pageBySlug(slug);
    if (!page) return null;
    const url = new URL(`/${page.slug}`, origin);
    return {
      titulo: page.titulo || undefined,
      nombre: page.nombre,
      cuenta: page.cuenta,
      banco: page.banco ?? undefined,
      logoUrl: page.logo_path ? brandingUrl(page.logo_path) : undefined,
      url: url.href,
      shortLink: `${url.host}${url.pathname}`,
    };
  }

  const cuenta = typeof params.c === "string" ? params.c : "";
  const result = parsePaymentPage(cuenta, params);
  if (!result.success || (await linkDisabled({ cuenta }))) return null;
  const link = result.data;
  return {
    titulo: link.titulo,
    nombre: link.nombre,
    cuenta: link.cuenta,
    banco: link.banco,
    url: new URL(paymentPagePath(link), origin).href,
  };
}
