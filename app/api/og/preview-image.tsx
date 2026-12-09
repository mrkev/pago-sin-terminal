import type { CSSProperties } from "react";

import type { Estilo } from "@/lib/estilos";
import { PREVIEW_HEIGHT, PREVIEW_WIDTH } from "@/lib/page-preview";

import { THEMES, type Theme } from "../historia/story-image";
import { type TextMeasurer, fitLines, sized } from "./fit-text";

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
};

// Space around the content, and between its parts.
const PAD_X = 56;
const PAD_TOP = 48;
const PAD_BOTTOM = 48;
const GAP = 24;
const CONTENT_WIDTH = PREVIEW_WIDTH - 2 * PAD_X;
const PANEL_PAD_X = 48;
const PANEL_PAD_Y = 28;
const FIELD_GAP = 48;
const LOGO_HEIGHT = 96;
/** About what "normal" line height comes to in these fonts. */
const NORMAL_LINE_HEIGHT = 1.25;
/** Measurement can differ slightly from how next/og breaks lines. */
const SAFETY = 0.96;

type Field = { label: string; value: string; mono?: boolean };

/** The heading: the page's title, else the name. */
function headingOf(data: PreviewData) {
  return data.titulo || data.nombre;
}

/** The details row; the name is left out when it's already the heading. */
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
 * Sizes text to fill the image: the details as one row across the full
 * width, as large as fits (up to the story image's size), and the heading
 * as large as fits in two lines in the height that's left.
 */
export function previewLayout(
  data: PreviewData,
  measurer: TextMeasurer,
): PreviewLayout {
  const theme = THEMES[data.estilo];
  const fields = fieldsOf(data);

  // Each field is as wide as its label or its value, whichever is wider.
  const widths = fields.map((field) =>
    Math.max(
      measurer.width(field.label, theme.label),
      measurer.width(field.value, valueStyle(theme, field)),
    ),
  );
  const total = widths.reduce((a, b) => a + b, 0);
  const available =
    (CONTENT_WIDTH - 2 * PANEL_PAD_X - FIELD_GAP * (fields.length - 1)) *
    SAFETY;
  const detailScale = Math.min(1, Math.max(0.5, available / total));
  // Past the smallest size, the row wraps.
  const rows = total * detailScale > available ? 2 : 1;
  const panelHeight =
    2 * PANEL_PAD_Y +
    rows *
      (fontSize(theme.label) + fontSize(theme.value)) *
      detailScale *
      NORMAL_LINE_HEIGHT +
    (rows - 1) * 20;

  const heading = headingOf(data);
  if (!heading) return { titleSize: 0, detailScale };

  const titleHeight =
    PREVIEW_HEIGHT -
    PAD_TOP -
    PAD_BOTTOM -
    panelHeight -
    GAP -
    (data.logoUrl ? LOGO_HEIGHT + GAP : 0);
  const base = fontSize(theme.title);
  const titleSize = fitLines(
    heading,
    (text) => measurer.width(text, sized(theme.title, 100)),
    {
      width: CONTENT_WIDTH * SAFETY,
      height: titleHeight,
      lineHeight: Number(theme.title.lineHeight ?? 1.2),
      maxLines: 2,
      min: Math.round(base * 0.4),
      max: Math.round(base * 1.6),
    },
  );
  return { titleSize, detailScale };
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
  const { titleSize, detailScale } = layout;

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
            flexWrap: "wrap",
            justifyContent: "space-around",
            gap: `20px ${FIELD_GAP}px`,
            width: "100%",
            padding: `${PANEL_PAD_Y}px ${PANEL_PAD_X}px`,
            ...theme.panel,
          }}
        >
          {fields.map((field) => (
            <div
              key={field.label}
              style={{ display: "flex", flexDirection: "column", gap: 4 }}
            >
              <div
                style={{
                  display: "flex",
                  ...sized(theme.label, fontSize(theme.label) * detailScale),
                }}
              >
                {field.label}
              </div>
              <div
                style={{
                  display: "flex",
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
