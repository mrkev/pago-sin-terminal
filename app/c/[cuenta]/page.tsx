import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { DisabledLink } from "@/components/payment-card/disabled-link";
import { PaymentCard } from "@/components/payment-card/payment-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cuentaBankName } from "@/lib/cuenta";
import {
  PAYMENT_PAGE_ROBOTS,
  linkPreviewImagePath,
  paymentPageMetadata,
} from "@/lib/page-preview";
import { parsePaymentPage, paymentPagePath } from "@/lib/payment-page";
import { reportPath } from "@/lib/report";
import { requestOrigin } from "@/lib/site-url";
import { linkDisabled } from "@/lib/supabase/pages";

type Props = {
  params: Promise<{ cuenta: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function load({ params, searchParams }: Props) {
  const { cuenta } = await params;
  // Anything not shaped like a CLABE or card number isn't a payment page.
  if (!/^(\d{16}|\d{18})$/.test(cuenta)) notFound();
  return parsePaymentPage(cuenta, await searchParams);
}

/** Taken down after reports? Cached so metadata and page share it. */
const disabled = cache((cuenta: string) => linkDisabled({ cuenta }));

export async function generateMetadata(props: Props): Promise<Metadata> {
  const result = await load(props);
  if (!result.success) {
    return { title: "Datos de pago", robots: PAYMENT_PAGE_ROBOTS };
  }
  const page = result.data;
  if (await disabled(page.cuenta)) {
    return { title: "Página desactivada", robots: PAYMENT_PAGE_ROBOTS };
  }
  return paymentPageMetadata({
    origin: await requestOrigin(),
    path: paymentPagePath(page),
    imagePath: linkPreviewImagePath(page),
    titulo: page.titulo,
    nombre: page.nombre,
    bank: cuentaBankName(page.cuenta, page.banco),
  });
}

export default async function PaymentPage(props: Props) {
  const result = await load(props);

  if (!result.success) {
    return (
      <main className="flex min-h-dvh items-start justify-center px-4 py-10">
        <Alert variant="destructive" className="max-w-md">
          <AlertTitle>Este enlace no funciona</AlertTitle>
          <AlertDescription>
            No pudimos leer los datos de este enlace. Pídele uno nuevo a quien
            te lo mandó.
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  const { cuenta } = result.data;
  if (await disabled(cuenta)) return <DisabledLink />;

  return (
    <PaymentCard
      {...result.data}
      variant="page"
      reportHref={reportPath({ cuenta })}
    />
  );
}
