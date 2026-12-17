import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";

import { DisabledLink } from "@/components/payment-card/disabled-link";
import { PaymentCard } from "@/components/payment-card/payment-card";
import { brandingUrl } from "@/lib/branding";
import { cuentaBankName } from "@/lib/cuenta";
import {
  PAYMENT_PAGE_ROBOTS,
  paymentPageMetadata,
  savedPreviewImagePath,
  savedPreviewVersion,
} from "@/lib/page-preview";
import { reportPath } from "@/lib/report";
import { asEstilo } from "@/lib/saved-page";
import { requestOrigin } from "@/lib/site-url";
import { isVisit, recordPageView } from "@/lib/supabase/page-views";
import { linkDisabled, pageBySlug } from "@/lib/supabase/pages";

type Props = { params: Promise<{ slug: string }> };

/** A saved page by its short link. Cached so metadata and page share it. */
const loadPage = cache(pageBySlug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadPage((await params).slug);
  if (!page) {
    return { title: "Página no disponible", robots: PAYMENT_PAGE_ROBOTS };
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
  const { slug } = await params;
  const page = await loadPage(slug);
  if (!page) {
    if (await linkDisabled({ slug })) return <DisabledLink />;
    notFound();
  }
  // An old link the owner changed (or different capitals): go to the
  // current one, so what's shared from here on is right.
  if (page.slug !== slug) redirect(`/${page.slug}`);

  if (isVisit(await headers())) {
    const cookieList = (await cookies()).getAll();
    after(() => recordPageView(page.slug, cookieList));
  }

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
      reportHref={reportPath({ slug: page.slug })}
    />
  );
}
