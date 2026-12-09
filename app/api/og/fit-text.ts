import { type Font as ParsedFont, parse } from "opentype.js";
import type { CSSProperties } from "react";

import type { Font } from "../historia/fonts";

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
    const font = this.font(
      String(style.fontFamily ?? this.defaultFamily),
      Number(style.fontWeight ?? 400),
      style.fontStyle === "italic" ? "italic" : "normal",
    );
    // Glyph by glyph: opentype.js's own measuring applies ligature rules,
    // and throws on some it doesn't support (Inter has them). Ligatures and
    // kerning change widths by a percent or two; callers leave a margin.
    let units = 0;
    for (const char of shown) units += font.charToGlyph(char).advanceWidth ?? 0;
    const spacing =
      Number(style.letterSpacing ?? 0) * Math.max(0, [...shown].length - 1);
    return (units / font.unitsPerEm) * Number(style.fontSize) + spacing;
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
 * The largest whole font size between min and max at which text wraps
 * (at spaces) into at most maxLines lines of the given width, and those
 * lines fit in the given height. Returns min if nothing fits.
 *
 * `measure` gives a string's width at font size 100; widths scale
 * linearly with font size.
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
  const words = text.split(/\s+/).filter(Boolean);
  const wordWidths = words.map((word) => measure(word) / 100);
  const spaceWidth = measure(" ") / 100;

  function fits(size: number): boolean {
    let lines = 1;
    let line = 0;
    for (const unit of wordWidths) {
      const word = unit * size;
      if (word > width) return false;
      if (line === 0) line = word;
      else if (line + spaceWidth * size + word <= width) {
        line += spaceWidth * size + word;
      } else {
        lines++;
        line = word;
      }
    }
    return lines <= maxLines && lines * lineHeight * size <= height;
  }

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
