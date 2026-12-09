import type { CSSProperties } from "react";

import type { Estilo } from "@/lib/estilos";
import { PREVIEW_HEIGHT, PREVIEW_WIDTH } from "@/lib/page-preview";

import { THEMES, type Theme } from "../historia/story-image";
import { type TextMeasurer, countLines, fitLines, sized } from "./fit-text";

/** Everything a link preview image shows, already formatted. */
export type PreviewData = {
  estilo: Estilo;
  titulo?: string;
  nombre?: string;
  bank?: string;
  cuentaLabel: string;
  /** Only the last digits, e.g. "···· 0002". */
  cuenta: string;
  logoUrl?: string;
  fondoUrl?: string;
};

/** Sizes worked out by measuring the text; see previewLayout. */
export type PreviewLayout = {
  /** Heading font size, 0 without a heading. */
  titleSize: number;
  /** Detail text size, relative to the story image's. */
  detailScale: number;
  /** Widths of the details' columns. */
  labelWidth: number;
  valueWidth: number;
  /** Per detail row: top margins that put label and value on one baseline. */
  offsets: { label: number; value: number }[];
};

// Space around the content, and between its parts. The bottom is roomier:
// some apps (X, iMessage) lay the page's title over the bottom-left.
const PAD_X = 56;
const PAD_TOP = 44;
const PAD_BOTTOM = 100;
const GAP = 28;
const CONTENT_WIDTH = PREVIEW_WIDTH - 2 * PAD_X;
const CONTENT_HEIGHT = PREVIEW_HEIGHT - PAD_TOP - PAD_BOTTOM;
const PANEL_PAD_X = 44;
const PANEL_PAD_Y = 24;
const COLUMN_GAP = 40;
const ROW_GAP = 8;
const LOGO_HEIGHT = 96;
/** Sizes relative to the story image's: heading and details. */
const TITLE_SCALE = { min: 0.4, max: 1.2 };
const DETAIL_SCALE = { min: 0.55, max: 1.25 };
/** With a heading, the details take at most this share of the height. */
const DETAILS_SHARE = 0.6;
/** About what "normal" line height comes to in these fonts. */
const NORMAL_LINE_HEIGHT = 1.25;
/** Measurement can differ slightly from how next/og breaks lines. */
const SAFETY = 0.96;

type Field = { label: string; value: string; mono?: boolean };

/** The heading: the page's title, else the name. */
function headingOf(data: PreviewData) {
  return data.titulo || data.nombre;
}

/** The detail rows; the name is left out when it's already the heading. */
function fieldsOf(data: PreviewData): Field[] {
  return [
    data.titulo && data.nombre && { label: "Nombre", value: data.nombre },
    data.bank && { label: "Banco", value: data.bank },
    { label: data.cuentaLabel, value: data.cuenta, mono: true },
  ].filter(Boolean) as Field[];
}

function valueStyle(theme: Theme, field: Field): CSSProperties {
  return field.mono ? { ...theme.value, ...theme.mono } : theme.value;
}

const fontSize = (style: CSSProperties) => Number(style.fontSize);

/**
 * Sizes text to fill the image. The details are a table, label then value
 * on each row, as large as fits in the width and their share of the
 * height. The heading is as large as fits in two lines in what's left.
 */
export function previewLayout(
  data: PreviewData,
  measurer: TextMeasurer,
): PreviewLayout {
  const theme = THEMES[data.estilo];
  const fields = fieldsOf(data);
  const heading = headingOf(data);
  const logoHeight = data.logoUrl ? LOGO_HEIGHT + GAP : 0;
  const innerWidth = CONTENT_WIDTH - 2 * PANEL_PAD_X;
  const maxPanelHeight =
    (CONTENT_HEIGHT - logoHeight) * (heading ? DETAILS_SHARE : 1);

  /** The details at a scale, or null if they don't fit. */
  function detailsAt(scale: number) {
    const label = sized(theme.label, fontSize(theme.label) * scale);
    const labelColumn = Math.ceil(
      Math.max(...fields.map((f) => measurer.width(f.label, label))),
    );
    const maxValueColumn = innerWidth - COLUMN_GAP - labelColumn;
    const values = fields.map((f) =>
      sized(valueStyle(theme, f), fontSize(theme.value) * scale),
    );
    const widest = Math.max(
      ...fields.map((f, i) => measurer.width(f.value, values[i])),
    );
    // As wide as the widest value, unless that's too wide: then the long
    // values (a name, a bank) wrap within it, so it needs a set width.
    const valueColumn = Math.floor(Math.min(widest / SAFETY, maxValueColumn));
    const lines = fields.map((f, i) =>
      countLines(
        f.value,
        (text) => measurer.width(text, sized(values[i], 100)),
        Number(values[i].fontSize),
        valueColumn * SAFETY,
      ),
    );
    // The account number never wraps; anything else, up to two lines.
    if (fields.some((f, i) => lines[i] > (f.mono ? 1 : 2))) return null;
    const lineCount = lines.reduce((a, b) => a + b, 0);
    const height =
      2 * PANEL_PAD_Y +
      lineCount * fontSize(theme.value) * scale * NORMAL_LINE_HEIGHT +
      ROW_GAP * (fields.length - 1);
    if (height > maxPanelHeight) return null;
    return {
      scale,
      labelColumn,
      valueColumn,
      height,
      // Rows are top-aligned; push down whichever text sits higher so
      // label and value share a baseline.
      offsets: fields.map((_, i) => {
        const drop = measurer.ascent(values[i]) - measurer.ascent(label);
        return { label: Math.max(0, drop), value: Math.max(0, -drop) };
      }),
    };
  }

  // The largest scale that fits, trying from the top in small steps.
  let details = null;
  for (
    let scale = DETAIL_SCALE.max;
    scale >= DETAIL_SCALE.min && !details;
    scale -= 0.025
  ) {
    details = detailsAt(scale);
  }
  // Nothing fits (extremely long text): the smallest size, overflowing.
  details ??= detailsAt(DETAIL_SCALE.min) ?? {
    scale: DETAIL_SCALE.min,
    labelColumn: Math.ceil(innerWidth * 0.25),
    valueColumn: Math.floor(innerWidth * 0.75 - COLUMN_GAP),
    height: maxPanelHeight,
    offsets: fields.map(() => ({ label: 0, value: 0 })),
  };

  const layout = {
    detailScale: details.scale,
    labelWidth: details.labelColumn,
    valueWidth: details.valueColumn,
    offsets: details.offsets,
  };
  if (!heading) return { ...layout, titleSize: 0 };

  const base = fontSize(theme.title);
  const titleSize = fitLines(
    heading,
    (text) => measurer.width(text, sized(theme.title, 100)),
    {
      width: CONTENT_WIDTH * SAFETY,
      height: CONTENT_HEIGHT - details.height - GAP - logoHeight,
      lineHeight: Number(theme.title.lineHeight ?? 1.2),
      maxLines: 2,
      min: Math.round(base * TITLE_SCALE.min),
      max: Math.round(base * TITLE_SCALE.max),
    },
  );
  return { ...layout, titleSize };
}

/** A 1200×630 link preview of a payment page, for next/og. */
export function PreviewImage({
  data,
  layout,
}: {
  data: PreviewData;
  layout: PreviewLayout;
}) {
  const theme = THEMES[data.estilo];
  const overPhoto = Boolean(data.fondoUrl);
  const heading = headingOf(data);
  const fields = fieldsOf(data);
  const { titleSize, detailScale, labelWidth, valueWidth, offsets } = layout;

  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        fontFamily: theme.font,
        background: theme.background,
      }}
    >
      {data.fondoUrl && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- next/og */}
          <img
            src={data.fondoUrl}
            alt=""
            width={PREVIEW_WIDTH}
            height={PREVIEW_HEIGHT}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: PREVIEW_WIDTH,
              height: PREVIEW_HEIGHT,
              objectFit: "cover",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: 0,
              left: 0,
              width: PREVIEW_WIDTH,
              height: PREVIEW_HEIGHT,
              backgroundImage:
                "linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.65))",
            }}
          />
        </>
      )}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          // Only matters with no logo or heading: centers the details.
          justifyContent: "center",
          gap: GAP,
          width: "100%",
          height: "100%",
          padding: `${PAD_TOP}px ${PAD_X}px ${PAD_BOTTOM}px`,
        }}
      >
        {/* Logo and heading take whatever height the details leave. */}
        {(data.logoUrl || heading) && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: GAP,
              flexGrow: 1,
              width: "100%",
            }}
          >
            {data.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- next/og
              <img
                src={data.logoUrl}
                alt=""
                height={LOGO_HEIGHT}
                style={{ maxWidth: 480, objectFit: "contain" }}
              />
            )}
            {heading && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  textAlign: "center",
                  wordBreak: "break-word",
                  color: theme.headerColor,
                  ...sized(theme.title, titleSize),
                  ...(overPhoto ? { color: "#ffffff" } : {}),
                }}
              >
                {heading}
              </div>
            )}
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: ROW_GAP,
            maxWidth: "100%",
            padding: `${PANEL_PAD_Y}px ${PANEL_PAD_X}px`,
            ...theme.panel,
          }}
        >
          {fields.map((field, i) => (
            <div
              key={field.label}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: COLUMN_GAP,
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexShrink: 0,
                  width: labelWidth,
                  marginTop: offsets[i].label,
                  ...sized(theme.label, fontSize(theme.label) * detailScale),
                }}
              >
                {field.label}
              </div>
              <div
                style={{
                  display: "flex",
                  flexShrink: 0,
                  width: valueWidth,
                  marginTop: offsets[i].value,
                  wordBreak: "break-word",
                  ...sized(
                    valueStyle(theme, field),
                    fontSize(theme.value) * detailScale,
                  ),
                }}
              >
                {field.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
