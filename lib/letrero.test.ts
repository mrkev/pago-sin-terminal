import { describe, expect, it } from "vitest";

import { EJEMPLOS } from "./ejemplos";
import { LETRERO_PATH, linkSignPath, savedSignPath } from "./letrero";
import { parsePaymentPage } from "./payment-page";

describe("sign paths", () => {
  it("round-trips a free link through the sign's URL", () => {
    for (const ejemplo of Object.values(EJEMPLOS)) {
      const url = new URL(linkSignPath(ejemplo), "https://x.test");
      expect(url.pathname).toBe(LETRERO_PATH);
      const params = Object.fromEntries(url.searchParams);
      const parsed = parsePaymentPage(params.c, params);
      // What the sign shows; the style is left out of links when default.
      const { cuenta, titulo, nombre } = ejemplo;
      expect(parsed.success && parsed.data).toMatchObject({
        cuenta,
        titulo,
        nombre,
      });
    }
  });

  it("names a saved page by its slug", () => {
    expect(savedSignPath("tacos-2go")).toBe(`${LETRERO_PATH}?slug=tacos-2go`);
  });
});
