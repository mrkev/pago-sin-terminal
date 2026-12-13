import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PaymentCard } from "@/components/payment-card/payment-card";
import { cuentaBankName } from "@/lib/cuenta";
import { EJEMPLO_PAGE, EJEMPLO_PATH } from "@/lib/ejemplos";
import { paymentPageMetadata } from "@/lib/page-preview";
import { SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = paymentPageMetadata({
  origin: SITE_URL,
  path: EJEMPLO_PATH,
  imagePath: "/api/og/ejemplo",
  titulo: EJEMPLO_PAGE.titulo,
  nombre: EJEMPLO_PAGE.nombre,
  bank: cuentaBankName(EJEMPLO_PAGE.cuenta),
});

/**
 * The landing page's example, as a saved page looks: short link, logo and
 * photo. Static, with a banner so nobody tries to pay the made-up account.
 */
export default function EjemploPage() {
  return (
    // The card fills what the banner leaves, instead of a whole screen.
    <div className="flex min-h-dvh flex-col [&_.pc]:min-h-0! [&_.pc]:flex-1">
      <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-neutral-950 px-4 py-2.5 text-center text-sm text-neutral-50">
        <span>
          <strong>Página de ejemplo.</strong> No transfieras a esta cuenta.
        </span>
        <Link
          href="/crear"
          className="inline-flex items-center gap-1 font-semibold underline underline-offset-4"
        >
          Crea la tuya
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </p>
      <PaymentCard
        variant="page"
        cuenta={EJEMPLO_PAGE.cuenta}
        titulo={EJEMPLO_PAGE.titulo}
        nombre={EJEMPLO_PAGE.nombre}
        estilo={EJEMPLO_PAGE.estilo}
        logoUrl={EJEMPLO_PAGE.logoUrl}
        fondoUrl={EJEMPLO_PAGE.fondoUrl}
      />
    </div>
  );
}
