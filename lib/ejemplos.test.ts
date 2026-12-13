import { describe, expect, it } from "vitest";

import { EJEMPLOS } from "./ejemplos";
import { ESTILOS } from "./estilos";
import { paymentLinkSchema } from "./payment-page";

describe("landing page examples", () => {
  it("has one valid page per style", () => {
    for (const estilo of ESTILOS) {
      const ejemplo = EJEMPLOS[estilo];
      expect(ejemplo.estilo).toBe(estilo);
      // The example link and images fail if the page doesn't validate.
      expect(paymentLinkSchema.parse(ejemplo)).toEqual(ejemplo);
    }
  });
});
