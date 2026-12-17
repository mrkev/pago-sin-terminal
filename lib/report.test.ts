import { describe, expect, it } from "vitest";

import { reportPath, reportSchema } from "./report";
import { RESERVED_SLUGS } from "./slug";

const base = { motivo: "fraude", detalle: "", contacto: "", sitio: "" };

describe("reportPath", () => {
  it("names a saved page or an account", () => {
    expect(reportPath({ slug: "tacos-ana" })).toBe("/reportar?slug=tacos-ana");
    expect(reportPath({ cuenta: "012180000000000002" })).toBe(
      "/reportar?c=012180000000000002",
    );
  });

  it("can't be taken as a short link", () => {
    expect(RESERVED_SLUGS.has("reportar")).toBe(true);
  });
});

describe("reportSchema", () => {
  it("accepts a report about a page or an account", () => {
    expect(reportSchema.safeParse({ ...base, slug: "tacos" }).success).toBe(
      true,
    );
    expect(
      reportSchema.safeParse({ ...base, cuenta: "012180000000000002" }).success,
    ).toBe(true);
  });

  it("needs a target and a known reason", () => {
    expect(reportSchema.safeParse(base).success).toBe(false);
    expect(
      reportSchema.safeParse({ ...base, slug: "tacos", motivo: "spam" })
        .success,
    ).toBe(false);
  });

  it("rejects what only bots fill in", () => {
    const result = reportSchema.safeParse({
      ...base,
      slug: "tacos",
      sitio: "http://spam.example",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["sitio"]);
  });
});
