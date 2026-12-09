import { describe, expect, it } from "vitest";

import { countLines, fitLines, sized } from "./fit-text";

// A monospace stand-in: each character is 0.5em wide.
const measure = (text: string) => text.length * 50;
const opts = { lineHeight: 1, maxLines: 2, min: 10, max: 200 };

describe("fitLines", () => {
  it("grows short text up to the max, or until it fills the width", () => {
    expect(
      fitLines("Ana", measure, { ...opts, width: 1000, height: 1000 }),
    ).toBe(200);
    // 12 characters at 0.5em fill 600px at 100.
    expect(
      fitLines("Kevin Chavez", measure, {
        ...opts,
        maxLines: 1,
        width: 600,
        height: 1000,
      }),
    ).toBe(100);
  });

  it("wraps onto a second line when that allows a bigger size", () => {
    // One line: 12 chars in 600px → 100. Two lines of 5 chars → 240,
    // limited by the height: 2 lines × 150 ≤ 300.
    expect(
      fitLines("Kevin Chavez", measure, { ...opts, width: 600, height: 300 }),
    ).toBe(150);
  });

  it("keeps the longest word on one line", () => {
    // "Supercalifragilistic" is 20 chars: at most 600 / 10 = 60.
    expect(
      fitLines("Supercalifragilistic tacos", measure, {
        ...opts,
        width: 600,
        height: 1000,
      }),
    ).toBe(60);
  });

  it("gives the minimum when nothing fits", () => {
    expect(
      fitLines("a".repeat(100), measure, { ...opts, width: 100, height: 100 }),
    ).toBe(10);
  });
});

describe("countLines", () => {
  it("wraps at spaces, and flags a word wider than the width", () => {
    // At size 100 each character is 50px wide: "Ana Prueba" is 500px.
    expect(countLines("Ana Prueba", measure, 100, 500)).toBe(1);
    expect(countLines("Ana Prueba", measure, 100, 499)).toBe(2);
    expect(countLines("Ana Prueba", measure, 50, 250)).toBe(1);
    expect(countLines("Supercalifragilistic", measure, 100, 600)).toBe(
      Infinity,
    );
  });

  it("doesn't break at no-break spaces", () => {
    // "WhatsApp: 55 1234 5678" with the number held together (12 chars).
    expect(
      countLines("WhatsApp: 55\u00a01234\u00a05678", measure, 100, 600),
    ).toBe(2);
    expect(
      countLines("WhatsApp: 55\u00a01234\u00a05678", measure, 100, 500),
    ).toBe(Infinity);
  });
});

describe("sized", () => {
  it("scales letter spacing with the font size", () => {
    expect(sized({ fontSize: 96, letterSpacing: 4 }, 48)).toEqual({
      fontSize: 48,
      letterSpacing: 2,
    });
    expect(sized({ fontSize: 96, fontWeight: 800 }, 48)).toEqual({
      fontSize: 48,
      fontWeight: 800,
    });
  });
});
