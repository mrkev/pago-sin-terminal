"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

import { MAX_PAGES } from "@/lib/saved-page";
import { cn } from "@/lib/utils";

export type PageSummary = { id: number; slug: string; label: string };

const pill =
  "inline-flex h-8 max-w-48 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors";

/**
 * The signed-in user's pages, to switch between them, plus "Nueva página"
 * while there's room. Past the limit, more pages are "coming soon".
 */
export function PageSwitcher({
  pages,
  currentId,
  hasUnsavedChanges,
}: {
  pages: PageSummary[];
  /** The page being edited; null for a new one. */
  currentId: number | null;
  hasUnsavedChanges: boolean;
}) {
  /** Leaving with unsaved changes loses them: ask first. */
  function confirmLeave(event: React.MouseEvent) {
    if (
      hasUnsavedChanges &&
      !window.confirm("Tienes cambios sin guardar. ¿Salir sin guardarlos?")
    ) {
      event.preventDefault();
    }
  }

  const isNew = currentId === null;

  return (
    <nav aria-label="Tus páginas" className="mb-6">
      <h2 className="mb-2 text-sm font-medium text-muted-foreground">
        Tus páginas
      </h2>
      <ul className="flex flex-wrap gap-2">
        {pages.map((page) => {
          const current = page.id === currentId;
          return (
            <li key={page.id} className="min-w-0">
              <Link
                href={`/crear?pagina=${page.id}`}
                aria-current={current ? "page" : undefined}
                onClick={current ? undefined : confirmLeave}
                title={`/${page.slug}`}
                className={cn(
                  pill,
                  current
                    ? "border-primary bg-primary text-primary-foreground"
                    : "hover:bg-accent",
                )}
              >
                <span className="truncate">{page.label}</span>
              </Link>
            </li>
          );
        })}

        {isNew && (
          <li>
            <span
              aria-current="page"
              className={cn(
                pill,
                "border-primary bg-primary text-primary-foreground",
              )}
            >
              Nueva página
            </span>
          </li>
        )}

        {!isNew && pages.length < MAX_PAGES && (
          <li>
            <Link
              href="/crear?nueva"
              onClick={confirmLeave}
              className={cn(pill, "border-dashed hover:bg-accent")}
            >
              <Plus className="size-4" aria-hidden />
              Nueva página
            </Link>
          </li>
        )}

        {pages.length >= MAX_PAGES && (
          <li>
            <span
              aria-disabled
              title={`Por ahora puedes tener hasta ${MAX_PAGES} páginas`}
              className={cn(
                pill,
                "cursor-not-allowed border-dashed text-muted-foreground",
              )}
            >
              <Plus className="size-4" aria-hidden />
              Más páginas
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[0.6875rem] font-medium">
                Próximamente
              </span>
            </span>
          </li>
        )}
      </ul>
    </nav>
  );
}
