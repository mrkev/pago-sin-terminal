import { ShieldAlert } from "lucide-react";

/**
 * Shown instead of a payment page that was taken down after reports, so
 * whoever opens an old link or QR is warned rather than left guessing.
 */
export function DisabledLink() {
  return (
    <main className="flex min-h-dvh items-start justify-center px-4 py-16">
      <div className="max-w-md space-y-3 rounded-xl border border-destructive/40 bg-destructive/5 p-6">
        <ShieldAlert className="size-8 text-destructive" aria-hidden />
        <h1 className="text-xl font-semibold">Esta página fue desactivada</h1>
        <p className="text-sm text-muted-foreground">
          La desactivamos después de recibir reportes. No transfieras a los
          datos que te hayan compartido con ella.
        </p>
        <p className="text-sm text-muted-foreground">
          Si ya transferiste, comunícate con tu banco lo antes posible.
        </p>
      </div>
    </main>
  );
}
