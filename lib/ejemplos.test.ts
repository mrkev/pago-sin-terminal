import { describe, expect, it } from "vitest";

import { EJEMPLOS, EJEMPLO_PAGE } from "./ejemplos";
import { ESTILOS } from "./estilos";
import { paymentLinkSchema } from "./payment-page";
import { RESERVED_SLUGS, slugSchema } from "./slug";

describe("landing page examples", () => {
  it("has one valid page per style", () => {
    for (const estilo of ESTILOS) {
      const ejemplo = EJEMPLOS[estilo];
      expect(ejemplo.estilo).toBe(estilo);
      // The example link and images fail if the page doesn't validate.
      expect(paymentLinkSchema.parse(ejemplo)).toEqual(ejemplo);
    }
  });

  it("serves the example at a link nobody else can take", () => {
    expect(RESERVED_SLUGS.has(EJEMPLO_PAGE.slug)).toBe(true);
    expect(slugSchema.safeParse(EJEMPLO_PAGE.slug).success).toBe(false);
  });
});
