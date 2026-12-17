import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { TIPO_CUENTA_LABEL, formatCuenta, tipoCuenta } from "@/lib/cuenta";
import { requestOrigin } from "@/lib/site-url";
import { linkDisabled, pageBySlug } from "@/lib/supabase/pages";

import { ReportForm } from "./report-form";

export const metadata: Metadata = {
  title: "Reportar una página",
  robots: { index: false, follow: false },
};

/**
 * Report a payment page: `?slug=` for a saved page, `?c=<cuenta>` for a
 * free link. Reached from the link at the bottom of every payment page.
 */
export default async function ReportarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const slug = typeof params.slug === "string" ? params.slug : undefined;
  const cuenta = typeof params.c === "string" ? params.c : undefined;

  let target: { slug: string } | { cuenta: string };
  let description: string;
  if (slug) {
    const page = await pageBySlug(slug);
    // A page already taken down can still be reported (more evidence).
    if (!page && !(await linkDisabled({ slug }))) notFound();
    target = { slug: page?.slug ?? slug.toLowerCase() };
    const host = (await requestOrigin()).host;
    description = page?.titulo
      ? `${page.titulo} (${host}/${target.slug})`
      : `${host}/${target.slug}`;
  } else if (cuenta && /^(\d{16}|\d{18})$/.test(cuenta)) {
    target = { cuenta };
    const tipo = tipoCuenta(cuenta);
    description = `${tipo ? TIPO_CUENTA_LABEL[tipo] : "Cuenta"} ${formatCuenta(cuenta)}`;
  } else {
    notFound();
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      <p className="mb-6 text-sm">
        <Link href="/" className="font-bold">
          CLABE.club
        </Link>
      </p>
      <h1 className="text-2xl font-bold">Reportar una página</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Página reportada:{" "}
        <span className="font-medium text-foreground">{description}</span>
      </p>
      <p className="mt-4 text-sm text-muted-foreground">
        CLABE.club no maneja dinero: cada página solo muestra los datos que
        escribió quien la creó. Si algo no está bien, avísanos y la revisaremos.
      </p>
      <ReportForm target={target} />
    </main>
  );
}
