import { type Font as ParsedFont, parse } from "opentype.js";
import type { CSSProperties } from "react";

import type { Font } from "../imagen/fonts";

/**
 * next/og lays text out but can't size it to fit a box, so we measure it
 * first with the same font files it draws with.
 */
export class TextMeasurer {
  private parsed = new Map<Font, ParsedFont>();

  constructor(
    private fonts: Font[],
    /** The family when a style doesn't name one. */
    private defaultFamily: string,
  ) {}

  /** Width in px of text on one line, in a style with a px fontSize. */
  width(text: string, style: CSSProperties): number {
    const shown =
      style.textTransform === "uppercase" ? text.toUpperCase() : text;
    const font = this.fontFor(style);
    // Glyph by glyph: opentype.js's own measuring applies ligature rules,
    // and throws on some it doesn't support (Inter has them). Ligatures and
    // kerning change widths by a percent or two; callers leave a margin.
    let units = 0;
    for (const char of shown) units += font.charToGlyph(char).advanceWidth ?? 0;
    const spacing =
      Number(style.letterSpacing ?? 0) * Math.max(0, [...shown].length - 1);
    return (units / font.unitsPerEm) * Number(style.fontSize) + spacing;
  }

  /**
   * Distance in px from the top of a line to the text's baseline, with
   * "normal" line height (next/og's default), in a style with a px size.
   */
  ascent(style: CSSProperties): number {
    const font = this.fontFor(style);
    return (font.ascender / font.unitsPerEm) * Number(style.fontSize);
  }

  /**
   * Height in px of a line of text as next/og lays it out: the style's
   * lineHeight times its size, or for "normal", ascender to descender.
   */
  lineHeight(style: CSSProperties): number {
    const size = Number(style.fontSize);
    if (typeof style.lineHeight === "number") return style.lineHeight * size;
    const font = this.fontFor(style);
    return ((font.ascender - font.descender) / font.unitsPerEm) * size;
  }

  private fontFor(style: CSSProperties) {
    return this.font(
      String(style.fontFamily ?? this.defaultFamily),
      Number(style.fontWeight ?? 400),
      style.fontStyle === "italic" ? "italic" : "normal",
    );
  }

  /** The loaded font closest to what was asked for, as next/og picks. */
  private font(family: string, weight: number, style: Font["style"]) {
    const candidates = this.fonts.filter((f) => f.name === family);
    const sameStyle = candidates.filter((f) => f.style === style);
    const pool = sameStyle.length > 0 ? sameStyle : candidates;
    if (pool.length === 0) throw new Error(`Font not loaded: ${family}`);
    const best = pool.reduce((a, b) =>
      Math.abs(b.weight - weight) < Math.abs(a.weight - weight) ? b : a,
    );
    let parsed = this.parsed.get(best);
    if (!parsed) {
      parsed = parse(best.data);
      this.parsed.set(best, parsed);
    }
    return parsed;
  }
}

/**
 * A style at another font size. Letter spacing is scaled along with it,
 * since the themes give it in px for their own font size.
 */
export function sized(style: CSSProperties, fontSize: number): CSSProperties {
  const base = Number(style.fontSize);
  const result: CSSProperties = { ...style, fontSize };
  if (style.letterSpacing !== undefined) {
    result.letterSpacing = (Number(style.letterSpacing) / base) * fontSize;
  }
  return result;
}

/**
 * How many lines text wraps into (at spaces) at a font size and width, or
 * Infinity if a word is wider than the width. `measure` gives a string's
 * width at font size 100; widths scale linearly with font size.
 */
export function countLines(
  text: string,
  measure: (text: string) => number,
  size: number,
  width: number,
): number {
  const space = (measure(" ") / 100) * size;
  let lines = 1;
  let line = 0;
  // Breaks at spaces, but not no-break spaces (\s would include them).
  for (const word of text.split(/[ \t\n]+/).filter(Boolean)) {
    const w = (measure(word) / 100) * size;
    if (w > width) return Infinity;
    if (line === 0) line = w;
    else if (line + space + w <= width) line += space + w;
    else {
      lines++;
      line = w;
    }
  }
  return lines;
}

/**
 * The largest whole font size between min and max at which text wraps
 * into at most maxLines lines of the given width, and those lines fit in
 * the given height. Returns min if nothing fits.
 */
export function fitLines(
  text: string,
  measure: (text: string) => number,
  {
    width,
    height,
    lineHeight,
    maxLines,
    min,
    max,
  }: {
    width: number;
    height: number;
    lineHeight: number;
    maxLines: number;
    min: number;
    max: number;
  },
): number {
  // Measure each piece once; countLines would measure per size.
  const widths = new Map<string, number>();
  const cached = (t: string) => {
    if (!widths.has(t)) widths.set(t, measure(t));
    return widths.get(t)!;
  };
  const fits = (size: number) => {
    const lines = countLines(text, cached, size, width);
    return lines <= maxLines && lines * lineHeight * size <= height;
  };

  if (!fits(min)) return min;
  let lo = min;
  let hi = max;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (fits(mid)) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}
