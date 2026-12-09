import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { PaymentCard } from "@/components/payment-card/payment-card";
import { brandingUrl } from "@/lib/branding";
import { cuentaBankName } from "@/lib/cuenta";
import {
  PAYMENT_PAGE_ROBOTS,
  paymentPageMetadata,
  savedPreviewImagePath,
  savedPreviewVersion,
} from "@/lib/page-preview";
import { asEstilo } from "@/lib/saved-page";
import { requestOrigin } from "@/lib/site-url";
import { pageBySlug } from "@/lib/supabase/pages";

type Props = { params: Promise<{ slug: string }> };

/** A saved page by its short link. Cached so metadata and page share it. */
const loadPage = cache(pageBySlug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadPage((await params).slug);
  if (!page) {
    return { title: "Página no encontrada", robots: PAYMENT_PAGE_ROBOTS };
  }
  return paymentPageMetadata({
    origin: await requestOrigin(),
    path: `/${page.slug}`,
    imagePath: savedPreviewImagePath(page.slug, savedPreviewVersion(page)),
    titulo: page.titulo || undefined,
    nombre: page.nombre,
    bank: cuentaBankName(page.cuenta, page.banco ?? undefined),
  });
}

export default async function SavedPaymentPage({ params }: Props) {
  const page = await loadPage((await params).slug);
  if (!page) notFound();

  return (
    <PaymentCard
      variant="page"
      cuenta={page.cuenta}
      titulo={page.titulo || undefined}
      nombre={page.nombre}
      banco={page.banco ?? undefined}
      whatsapp={page.whatsapp ?? undefined}
      estilo={asEstilo(page.estilo)}
      logoUrl={page.logo_path ? brandingUrl(page.logo_path) : undefined}
      fondoUrl={page.fondo_path ? brandingUrl(page.fondo_path) : undefined}
      socials={{
        instagram: page.instagram ?? undefined,
        tiktok: page.tiktok ?? undefined,
        facebook: page.facebook ?? undefined,
      }}
    />
  );
}
