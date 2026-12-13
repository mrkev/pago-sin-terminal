import Link from "next/link";
import { notFound } from "next/navigation";

import {
  LEGAL_UPDATED,
  RESPONSABLE,
  RESPONSABLE_PLACEHOLDER,
  type Responsable,
} from "@/lib/legal";

/**
 * The privacy notice's and terms' shared layout. Their text comes as a
 * function of who's responsible, so placeholders show until that's set
 * (and the page 404s in production).
 */
export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: (responsable: Responsable) => React.ReactNode;
}) {
  if (!RESPONSABLE && process.env.NODE_ENV === "production") notFound();

  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-3xl items-center px-4">
          <Link href="/" className="text-lg font-bold">
            CLABE.club
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Última actualización: {LEGAL_UPDATED}
        </p>
        <div className="mt-10 text-pretty text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-12 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-foreground [&_li]:mt-2 [&_p]:mt-4 [&_strong]:text-foreground [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6">
          {children(RESPONSABLE ?? RESPONSABLE_PLACEHOLDER)}
        </div>
      </main>
    </>
  );
}
