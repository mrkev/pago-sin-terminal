import { describe, expect, it } from "vitest";

import { qrSvgDataUrl } from "./qr-svg";
import {
  SOCIAL_FORMATS,
  SOCIAL_FORMAT_INFO,
  isSocialFormat,
  linkSocialImagePath,
  savedSocialImagePath,
  socialImageFilename,
} from "./social-images";

describe("social image paths", () => {
  it("uses the slug for saved pages", () => {
    expect(savedSocialImagePath("chaneque-studio", "historia")).toBe(
      "/api/imagen?slug=chaneque-studio&formato=historia",
    );
  });

  it("carries a free link's params plus the cuenta", () => {
    expect(
      linkSocialImagePath(
        {
          cuenta: "5555555555554444",
          titulo: "Café",
          banco: "014",
          estilo: "garage",
        },
        "cuadrada",
      ),
    ).toBe(
      "/api/imagen?c=5555555555554444&t=Caf%C3%A9&b=014&s=garage&formato=cuadrada",
    );
    expect(
      linkSocialImagePath({ cuenta: "012180000000000002" }, "horizontal"),
    ).toBe("/api/imagen?c=012180000000000002&formato=horizontal");
  });
});

describe("social formats", () => {
  it("starts with the story, at 9:16", () => {
    expect(SOCIAL_FORMATS[0]).toBe("historia");
    const { width, height } = SOCIAL_FORMAT_INFO.historia;
    expect(width / height).toBe(9 / 16);
  });

  it("matches each format's stated ratio", () => {
    for (const format of SOCIAL_FORMATS) {
      const { width, height, ratio } = SOCIAL_FORMAT_INFO[format];
      const [w, h] = ratio.split(":").map(Number);
      expect(width / height).toBeCloseTo(w / h);
    }
  });

  it("recognizes format names", () => {
    expect(isSocialFormat("cuadrada")).toBe(true);
    expect(isSocialFormat("panorama")).toBe(false);
    expect(isSocialFormat(null)).toBe(false);
  });

  it("names files by format and type", () => {
    expect(socialImageFilename("historia", "image/png")).toBe(
      "clabe-club-historia.png",
    );
    expect(socialImageFilename("cuadrada", "image/jpeg")).toBe(
      "clabe-club-cuadrada.jpg",
    );
  });
});

describe("qrSvgDataUrl", () => {
  it("returns an SVG data URL with a quiet zone", () => {
    const url = qrSvgDataUrl("https://clabe.vercel.app/chaneque-studio");
    expect(url.startsWith("data:image/svg+xml;base64,")).toBe(true);
    const svg = Buffer.from(url.split(",")[1], "base64").toString();
    const size = Number(svg.match(/viewBox="0 0 (\d+) \1"/)?.[1]);
    // Version 3 (29 modules) or so, plus 4 modules of margin on each side.
    expect(size).toBeGreaterThanOrEqual(21 + 8);
    // No dark module in the quiet zone.
    expect(svg).not.toMatch(/M[0-3] /);
  });
});
