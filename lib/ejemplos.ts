import type { Estilo } from "./estilos";
import type { PaymentLink } from "./payment-page";

/**
 * Made-up payment pages for the landing page, one per style. The accounts
 * are valid CLABEs (control digit included) with an all-zeros account.
 */
export const EJEMPLOS: Record<Estilo, PaymentLink & { estilo: Estilo }> = {
  neutral: {
    cuenta: "014180000000000000",
    titulo: "Papelería Lupita",
    nombre: "Guadalupe Hernández Ruiz",
    estilo: "neutral",
  },
  elegante: {
    cuenta: "012180000000000002",
    titulo: "Café Ejemplar",
    nombre: "Lucía Ramírez Torres",
    estilo: "elegante",
  },
  garage: {
    cuenta: "072180000000000000",
    titulo: "Taller El Güero",
    nombre: "José Luis Pérez Soto",
    estilo: "garage",
  },
};

/** The one the hero, the "see an example" link and sample images use. */
export const EJEMPLO = EJEMPLOS.elegante;

/**
 * The example as a saved page, served at /cafe-ejemplar (a reserved slug):
 * the short link, logo and photo an account adds. Images are in public/.
 */
export const EJEMPLO_PAGE = {
  ...EJEMPLO,
  slug: "cafe-ejemplar",
  logoUrl: "/ejemplo/logo.png",
  fondoUrl: "/ejemplo/fondo.jpg",
};

export const EJEMPLO_PATH = `/${EJEMPLO_PAGE.slug}`;
