import { track } from "@vercel/analytics";

import type { Estilo } from "./estilos";
import type { SocialFormat } from "./social-images";

/**
 * Custom analytics events and their data. Never personal data: only which
 * button, where, and what kind. At most two properties each (Vercel's
 * limit on Pro).
 */
export type AnalyticsEvents = {
  /** A call to action on the landing page. */
  "Landing CTA": {
    cta: "crear" | "registro" | "entrar" | "mi-pagina" | "ejemplo";
    lugar: "header" | "hero" | "planes" | "final" | "footer";
  };
  /** The editor's QR or social images dialog, after validating. */
  "Output opened": { kind: "qr" | "imagenes"; cuenta: boolean };
  "Link copied": { from: "qr" | "imagenes" };
  "QR downloaded": { cuenta: boolean };
  "QR shared": { cuenta: boolean };
  /** The print button on the printable sign. */
  "Sign printed": { cuenta: boolean };
  "Image downloaded": { formato: SocialFormat };
  "Image shared": { formato: SocialFormat };
  "Page saved": { primera: boolean; estilo: Estilo };
  "Sign-in link sent": { mode: "signup" | "login" };
};

export function trackEvent<Name extends keyof AnalyticsEvents>(
  name: Name,
  data: AnalyticsEvents[Name],
): void {
  track(name, data);
}
