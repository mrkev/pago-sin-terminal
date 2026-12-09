import { describe, expect, it } from "vitest";

import {
  linkPreviewImagePath,
  maskCuenta,
  paymentPageMetadata,
  previewDescription,
  previewTitle,
  savedPreviewImagePath,
  savedPreviewVersion,
} from "./page-preview";

const CLABE = "032180000118359719";

describe("preview text", () => {
  it("titles with the heading, else the name", () => {
    expect(previewTitle({ titulo: "Chaneque", nombre: "Ana" })).toBe(
      "Chaneque",
    );
    expect(previewTitle({ titulo: "", nombre: "Ana" })).toBe("Ana");
    expect(previewTitle({})).toBe("Datos de pago");
  });

  it("describes who gets paid and where, never the number", () => {
    expect(previewDescription({ nombre: "Ana", bank: "BBVA México" })).toBe(
      "Datos para transferir a Ana · BBVA México.",
    );
    expect(previewDescription({ nombre: "Ana" })).toBe(
      "Datos para transferir a Ana.",
    );
    expect(previewDescription({ bank: "Banorte" })).toBe(
      "Datos para transferir a una cuenta de Banorte.",
    );
    expect(previewDescription({})).toBe(
      "Usa estos datos para pagar por transferencia.",
    );
  });

  it("shows only the last four digits", () => {
    expect(maskCuenta(CLABE)).toBe("···· 9719");
    expect(maskCuenta("5555555555554444")).toBe("···· 4444");
  });
});

describe("saved page preview version", () => {
  const page = {
    titulo: "Chaneque",
    nombre: "Ana",
    cuenta: CLABE,
    banco: null,
    estilo: "neutral",
    logo_path: null,
    fondo_path: null,
  };

  it("changes when anything shown changes", () => {
    const version = savedPreviewVersion(page);
    expect(savedPreviewVersion({ ...page })).toBe(version);
    for (const change of [
      { titulo: null },
      { nombre: "Beto" },
      { estilo: "garage" },
      { logo_path: "u/logo.png" },
      { fondo_path: "u/fondo.jpg" },
    ]) {
      expect(savedPreviewVersion({ ...page, ...change })).not.toBe(version);
    }
  });

  it("ignores what the preview doesn't show", () => {
    const withExtras = { ...page, whatsapp: "5512345678", slug: "otro" };
    expect(savedPreviewVersion(withExtras)).toBe(savedPreviewVersion(page));
  });
});

describe("preview image paths", () => {
  it("versions saved pages by their content", () => {
    expect(savedPreviewImagePath("chaneque", "abc")).toBe(
      "/api/og?slug=chaneque&v=abc",
    );
  });

  it("gives free links the link's own params", () => {
    expect(
      linkPreviewImagePath({ cuenta: CLABE, titulo: "Café", nombre: "Ana" }),
    ).toMatch(/^\/api\/og\?c=032180000118359719&t=Caf%C3%A9&n=Ana&v=\d+$/);
    expect(linkPreviewImagePath({ cuenta: CLABE })).toMatch(
      /^\/api\/og\?c=032180000118359719&v=\d+$/,
    );
  });
});

describe("paymentPageMetadata", () => {
  it("fills in the link preview tags", () => {
    const metadata = paymentPageMetadata({
      origin: new URL("https://clabe.club"),
      path: "/chaneque",
      imagePath: "/api/og?slug=chaneque&v=abc",
      nombre: "Ana",
      bank: "BBVA México",
    });
    expect(metadata).toMatchObject({
      metadataBase: new URL("https://clabe.club"),
      title: "Ana",
      robots: { index: false, follow: false },
      openGraph: {
        url: "/chaneque",
        title: "Ana – Transferencia bancaria",
        description: "Datos para transferir a Ana · BBVA México.",
        siteName: "CLABE.club",
        locale: "es_MX",
        images: [
          {
            url: "/api/og?slug=chaneque&v=abc",
            width: 1200,
            height: 630,
            alt: "Datos de pago de Ana",
          },
        ],
      },
      twitter: { card: "summary_large_image" },
    });
  });
});
