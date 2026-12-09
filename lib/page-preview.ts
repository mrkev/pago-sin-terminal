import type { Metadata } from "next";

import { type PaymentLink, paymentPagePath } from "./payment-page";

/**
 * Link previews (Open Graph) for payment pages: what chat apps show when
 * someone shares a page's link.
 */

/** The usual 1.91:1 preview image size. */
export const PREVIEW_WIDTH = 1200;
export const PREVIEW_HEIGHT = 630;

/**
 * Bump when the preview image's design changes. Apps cache previews by
 * URL, and this is part of every preview image's URL.
 */
const PREVIEW_DESIGN = 4;

/** Payment pages carry someone's bank details; keep them out of search. */
export const PAYMENT_PAGE_ROBOTS = { index: false, follow: false };

/** The preview's title: the page's heading, else the name. */
export function previewTitle(page: { titulo?: string; nombre?: string }) {
  return page.titulo || page.nombre || "Datos de pago";
}

/** Who gets the money and at which bank; never the account number. */
export function previewDescription(page: { nombre?: string; bank?: string }) {
  const { nombre, bank } = page;
  if (nombre)
    return `Datos para transferir a ${nombre}${bank ? ` · ${bank}` : ""}.`;
  if (bank) return `Datos para transferir a una cuenta de ${bank}.`;
  return "Usa estos datos para pagar por transferencia.";
}

/** Last four digits, e.g. "···· 0002": enough to recognize the account. */
export function maskCuenta(cuenta: string): string {
  return `···· ${cuenta.slice(-4)}`;
}

/** What a saved page's preview image shows. */
type SavedPreviewFields = {
  titulo: string | null;
  nombre: string;
  cuenta: string;
  banco: string | null;
  estilo: string;
  logo_path: string | null;
  fondo_path: string | null;
};

/**
 * A short hash of what a saved page's preview shows. It goes in the image
 * URL, so editing the page gives the image a new URL instead of leaving
 * apps with a cached old one.
 */
export function savedPreviewVersion(page: SavedPreviewFields): string {
  return fnv1a(
    JSON.stringify([
      PREVIEW_DESIGN,
      page.titulo,
      page.nombre,
      page.cuenta,
      page.banco,
      page.estilo,
      page.logo_path,
      page.fondo_path,
    ]),
  );
}

/** Preview image of a saved page. */
export function savedPreviewImagePath(slug: string, version: string): string {
  return `/api/og?${new URLSearchParams({ slug, v: version })}`;
}

/** Preview image of a free link: the same params as the link, plus `c`. */
export function linkPreviewImagePath(link: PaymentLink): string {
  const query = paymentPagePath(link).split("?")[1];
  return `/api/og?c=${link.cuenta}${query ? `&${query}` : ""}&v=${PREVIEW_DESIGN}`;
}

/** Title, description and link preview tags for a payment page. */
export function paymentPageMetadata({
  origin,
  path,
  imagePath,
  titulo,
  nombre,
  bank,
}: {
  /** Where the page was requested, so links stay on that domain. */
  origin: URL;
  path: string;
  imagePath: string;
  titulo?: string;
  nombre?: string;
  bank?: string;
}): Metadata {
  const title = previewTitle({ titulo, nombre });
  const description = previewDescription({ nombre, bank });
  const who = nombre || titulo;
  // Apps show this with the image, so it says what the link is for.
  const previewHeading = `${title} – Transferencia bancaria`;
  return {
    metadataBase: origin,
    title,
    description,
    robots: PAYMENT_PAGE_ROBOTS,
    openGraph: {
      type: "website",
      siteName: "CLABE.club",
      locale: "es_MX",
      url: path,
      title: previewHeading,
      description,
      images: [
        {
          url: imagePath,
          width: PREVIEW_WIDTH,
          height: PREVIEW_HEIGHT,
          alt: who ? `Datos de pago de ${who}` : "Datos de pago",
        },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}

/** 32-bit FNV-1a, in base 36. Not for security, just change detection. */
function fnv1a(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
