import type { CSSProperties, ReactNode } from "react";

import type { Estilo } from "@/lib/estilos";
import { SOCIAL_FORMAT_INFO, type SocialFormat } from "@/lib/social-images";

import { type TextMeasurer, countLines, sized } from "../og/fit-text";

/** Everything a social image shows, already formatted. */
export type SocialData = {
  estilo: Estilo;
  /** The page's heading; none if blank. */
  titulo?: string;
  nombre?: string;
  bank?: string;
  cuentaLabel: string;
  /** Formatted for reading, e.g. "0121 8000 …". */
  cuenta: string;
  /** Formatted, e.g. "55 1234 5678". */
  whatsapp?: string;
  socials: { network: string; handle: string }[];
  logoUrl?: string;
  fondoUrl?: string;
  qrDataUrl: string;
  /**
   * A short link people can type, without "https://". Only for saved pages;
   * free links are too long to show.
   */
  linkText?: string;
};

export type Theme = {
  font: string;
  background: string;
  /** Header text when there's no photo behind it. */
  headerColor: string;
  title: CSSProperties;
  pill: CSSProperties;
  panel: CSSProperties;
  label: CSSProperties;
  value: CSSProperties;
  mono: CSSProperties;
  footerColor: string;
};

/** Each style's look in generated images: social and link previews. */
export const THEMES: Record<Estilo, Theme> = {
  neutral: {
    font: "Inter",
    background: "#f5f5f5",
    headerColor: "#0a0a0a",
    title: { fontSize: 88, fontWeight: 700, lineHeight: 1.1 },
    pill: {
      fontSize: 34,
      color: "#525252",
      backgroundColor: "rgba(0,0,0,0.06)",
    },
    panel: {
      backgroundColor: "#ffffff",
      border: "2px solid #e5e5e5",
      borderRadius: 32,
      color: "#0a0a0a",
    },
    label: { fontSize: 32, color: "#737373" },
    value: { fontSize: 54, fontWeight: 700 },
    mono: { letterSpacing: 2 },
    footerColor: "#525252",
  },
  elegante: {
    font: "Cormorant Garamond",
    background: "radial-gradient(ellipse at 50% 0%, #5a4130 0%, #140f0c 65%)",
    headerColor: "#f5efe6",
    title: {
      fontSize: 120,
      fontWeight: 600,
      fontStyle: "italic",
      lineHeight: 1,
    },
    pill: {
      fontSize: 42,
      color: "#f5efe6",
      backgroundColor: "rgba(0,0,0,0.35)",
    },
    panel: {
      backgroundColor: "rgba(0,0,0,0.35)",
      borderRadius: 48,
      color: "#f5efe6",
    },
    label: { fontSize: 50, fontWeight: 700 },
    value: { fontSize: 58, fontWeight: 500 },
    mono: { letterSpacing: 2 },
    footerColor: "#f5efe6",
  },
  garage: {
    font: "Inter",
    background: "#000000",
    headerColor: "#f97316",
    title: {
      fontSize: 96,
      fontWeight: 800,
      lineHeight: 1.05,
      letterSpacing: 4,
      textTransform: "uppercase",
      color: "#f97316",
    },
    pill: { fontSize: 34, color: "#a1a1aa", backgroundColor: "transparent" },
    panel: {
      backgroundColor: "#18181b",
      border: "4px solid #f97316",
      borderRadius: 20,
      color: "#ffffff",
    },
    label: {
      fontSize: 28,
      fontWeight: 400,
      letterSpacing: 3,
      textTransform: "uppercase",
      color: "#f97316",
    },
    value: { fontSize: 52, fontWeight: 800 },
    mono: { fontFamily: "JetBrains Mono", fontWeight: 700 },
    footerColor: "#f97316",
  },
};

/**
 * How an image's parts are arranged:
 *   stack      heading, details, then the QR with its text below it
 *   stack-row  heading, details, then the QR with its text beside it
 *   columns    heading and details on the left, the QR on the right
 */
type Arrangement = "stack" | "stack-row" | "columns";

const ARRANGEMENT: Record<SocialFormat, Arrangement> = {
  historia: "stack",
  publicacion: "stack-row",
  cuadrada: "stack-row",
  horizontal: "columns",
};

/**
 * Space around the content, in px. Stories leave more at the top and
 * bottom, where Instagram shows the account name and the reply box.
 */
const PADDING: Record<SocialFormat, { x: number; y: number }> = {
  historia: { x: 90, y: 160 },
  publicacion: { x: 80, y: 72 },
  cuadrada: { x: 72, y: 64 },
  horizontal: { x: 80, y: 64 },
};

/**
 * Sizes in px at scale 1, where the themes' font sizes are also given.
 * Each image scales all of them together, as large as fits.
 */
const SIZE = {
  /** Between the heading, the details and the QR. */
  gap: 56,
  headerGap: 28,
  logo: 130,
  logoMaxWidth: 560,
  pillPadY: 10,
  pillPadX: 36,
  panelPadY: 56,
  panelPadX: 72,
  /** Room for the panel's border, which isn't scaled. */
  panelBorder: 4,
  fieldGap: 40,
  labelGap: 8,
  qr: 340,
  qrRadius: 28,
  /** Between the QR and the lines of text that go with it. */
  footerGap: 16,
  scanMargin: 8,
  /** Between the QR and its text when they're side by side. */
  qrTextGap: 40,
  columnGap: 72,
  socialsMargin: 12,
  chipGap: 20,
  chipPadY: 10,
  chipPadX: 28,
  chipBorder: 2,
  chipInnerGap: 12,
};

const SCAN: CSSProperties = { fontSize: 36 };
const LINK: CSSProperties = { fontSize: 44, fontWeight: 700 };
const PHONE: CSSProperties = { fontSize: 30 };
const CHIP: CSSProperties = { fontSize: 30 };

const PILL_TEXT = "Transferencia bancaria";
const SCALE = { min: 0.4, max: 1.2, step: 0.01 };
/** Measurement can differ slightly from how next/og breaks lines. */
const SAFETY = 0.96;

type Field = { label: string; value: string; mono?: boolean };

function fieldsOf(data: SocialData): Field[] {
  return [
    data.nombre && { label: "Nombre", value: data.nombre },
    data.bank && { label: "Banco", value: data.bank },
    { label: data.cuentaLabel, value: data.cuenta, mono: true },
  ].filter(Boolean) as Field[];
}

function valueStyle(theme: Theme, field: Field): CSSProperties {
  return field.mono ? { ...theme.value, ...theme.mono } : theme.value;
}

function scanText(data: SocialData) {
  return data.linkText ? "Escanea o entra a" : "Escanea para copiar los datos";
}

function phoneText(data: SocialData) {
  return data.whatsapp && `Comprobante por WhatsApp: ${data.whatsapp}`;
}

/** Every piece of text an image can show, to load just those glyphs. */
export function socialImageText(data: SocialData): string {
  return [
    data.titulo,
    PILL_TEXT,
    ...fieldsOf(data).flatMap((f) => [f.label, f.value]),
    scanText(data),
    data.linkText,
    phoneText(data),
    ...data.socials.flatMap((s) => [s.network, `@${s.handle}`]),
  ].join(" ");
}

/** How a social image is laid out; see socialLayout. */
export type SocialLayout = {
  arrangement: Arrangement;
  /** Size of everything relative to scale 1 (see SIZE). */
  scale: number;
  /** For "columns": each column's width in px. */
  leftWidth: number;
  rightWidth: number;
};

const sum = (heights: number[], gap: number) =>
  heights.reduce((a, b) => a + b, 0) + gap * Math.max(0, heights.length - 1);

/**
 * Measures the content at scale 1 for each width it could have, then
 * picks the largest scale at which it fits the image.
 */
export function socialLayout(
  data: SocialData,
  format: SocialFormat,
  measurer: TextMeasurer,
): SocialLayout {
  const theme = THEMES[data.estilo];
  const arrangement = ARRANGEMENT[format];
  const fields = fieldsOf(data);
  const phone = phoneText(data);

  const textWidth = (text: string, style: CSSProperties) =>
    measurer.width(text, style) / SAFETY;
  const lineHeight = (style: CSSProperties) => measurer.lineHeight(style);
  /** Height of text wrapped at a width; Infinity if a word won't fit. */
  const textHeight = (text: string, style: CSSProperties, width: number) =>
    countLines(
      text,
      (t) => measurer.width(t, sized(style, 100)),
      Number(style.fontSize),
      width * SAFETY,
    ) * lineHeight(style);

  function headerHeight(width: number) {
    if (textWidth(PILL_TEXT, theme.pill) + 2 * SIZE.pillPadX > width) {
      return Infinity;
    }
    return sum(
      [
        ...(data.logoUrl ? [SIZE.logo] : []),
        ...(data.titulo ? [textHeight(data.titulo, theme.title, width)] : []),
        2 * SIZE.pillPadY + lineHeight(theme.pill),
      ],
      SIZE.headerGap,
    );
  }

  function panelHeight(width: number) {
    const inner = width - 2 * (SIZE.panelPadX + SIZE.panelBorder);
    const rows = fields.map((field) => {
      const style = valueStyle(theme, field);
      // The account number stays on one line.
      const value = field.mono
        ? textWidth(field.value, style) <= inner
          ? lineHeight(style)
          : Infinity
        : textHeight(field.value, style, inner);
      return lineHeight(theme.label) + SIZE.labelGap + value;
    });
    return 2 * (SIZE.panelPadY + SIZE.panelBorder) + sum(rows, SIZE.fieldGap);
  }

  function socialsHeight(width: number) {
    let rows = 1;
    let row = 0;
    for (const s of data.socials) {
      const chip =
        2 * (SIZE.chipPadX + SIZE.chipBorder) +
        textWidth(s.network, CHIP) +
        SIZE.chipInnerGap +
        textWidth(`@${s.handle}`, CHIP);
      if (chip > width) return Infinity;
      if (row === 0) row = chip;
      else if (row + SIZE.chipGap + chip <= width) row += SIZE.chipGap + chip;
      else {
        rows++;
        row = chip;
      }
    }
    const chipHeight = 2 * (SIZE.chipPadY + SIZE.chipBorder) + lineHeight(CHIP);
    return rows * chipHeight + (rows - 1) * SIZE.chipGap;
  }

  /** The lines of text that go with the QR, at a width. */
  function footerHeights(width: number) {
    return [
      textHeight(scanText(data), SCAN, width),
      ...(data.linkText ? [textHeight(data.linkText, LINK, width)] : []),
      ...(phone ? [textHeight(phone, PHONE, width)] : []),
      ...(data.socials.length > 0
        ? [SIZE.socialsMargin + socialsHeight(width)]
        : []),
    ];
  }

  /** The QR with its text below it. */
  function qrStackHeight(width: number) {
    if (SIZE.qr > width) return Infinity;
    return (
      SIZE.qr +
      SIZE.footerGap +
      SIZE.scanMargin +
      sum(footerHeights(width), SIZE.footerGap)
    );
  }

  /** The QR with its text beside it. */
  function qrRowHeight(width: number) {
    const textColumn = width - SIZE.qr - SIZE.qrTextGap;
    return Math.max(SIZE.qr, sum(footerHeights(textColumn), SIZE.footerGap));
  }

  // In columns, the QR's column is as wide as its lines that can't wrap.
  const rightColumn = Math.max(
    SIZE.qr,
    textWidth(scanText(data), SCAN),
    data.linkText ? textWidth(data.linkText, LINK) : 0,
  );

  /** Height of the content at scale 1, given its width at scale 1. */
  function contentHeight(width: number) {
    switch (arrangement) {
      case "stack":
        return sum(
          [headerHeight(width), panelHeight(width), qrStackHeight(width)],
          SIZE.gap,
        );
      case "stack-row":
        return sum(
          [headerHeight(width), panelHeight(width), qrRowHeight(width)],
          SIZE.gap,
        );
      case "columns": {
        const left = width - rightColumn - SIZE.columnGap;
        return Math.max(
          sum([headerHeight(left), panelHeight(left)], SIZE.gap),
          qrStackHeight(rightColumn),
        );
      }
    }
  }

  const { width, height } = SOCIAL_FORMAT_INFO[format];
  const pad = PADDING[format];
  const boxWidth = width - 2 * pad.x;
  const boxHeight = height - 2 * pad.y;
  // The largest scale that fits, trying from the top in small steps. If
  // nothing does (absurdly long text), the smallest, overflowing.
  let steps = Math.round((SCALE.max - SCALE.min) / SCALE.step);
  let scale = SCALE.max;
  while (steps > 0 && contentHeight(boxWidth / scale) > boxHeight / scale) {
    steps--;
    scale = SCALE.min + steps * SCALE.step;
  }
  return {
    arrangement,
    scale,
    leftWidth: boxWidth - (rightColumn + SIZE.columnGap) * scale,
    rightWidth: rightColumn * scale,
  };
}

/** A social image of a payment page, in one of the formats, for next/og. */
export function SocialImage({
  data,
  format,
  layout,
}: {
  data: SocialData;
  format: SocialFormat;
  layout: SocialLayout;
}) {
  const theme = THEMES[data.estilo];
  const { width, height } = SOCIAL_FORMAT_INFO[format];
  const pad = PADDING[format];
  const { arrangement, scale } = layout;
  const px = (n: number) => n * scale;
  const scaled = (style: CSSProperties) =>
    sized(style, Number(style.fontSize) * scale);
  const overPhoto = Boolean(data.fondoUrl);
  const white = overPhoto ? { color: "#ffffff" } : {};
  const ink = overPhoto ? "#ffffff" : theme.footerColor;
  const beside = arrangement === "stack-row";
  const phone = phoneText(data);

  const header = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: px(SIZE.headerGap),
        flexShrink: 0,
        maxWidth: "100%",
      }}
    >
      {data.logoUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- next/og
        <img
          src={data.logoUrl}
          alt=""
          height={px(SIZE.logo)}
          style={{ maxWidth: px(SIZE.logoMaxWidth), objectFit: "contain" }}
        />
      )}
      {data.titulo && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            textAlign: "center",
            wordBreak: "break-word",
            color: theme.headerColor,
            ...scaled(theme.title),
            ...white,
          }}
        >
          {data.titulo}
        </div>
      )}
      <div
        style={{
          display: "flex",
          padding: `${px(SIZE.pillPadY)}px ${px(SIZE.pillPadX)}px`,
          borderRadius: 999,
          ...scaled(theme.pill),
          ...white,
        }}
      >
        {PILL_TEXT}
      </div>
    </div>
  );

  const panel = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: px(SIZE.fieldGap),
        width: "100%",
        flexShrink: 0,
        padding: `${px(SIZE.panelPadY)}px ${px(SIZE.panelPadX)}px`,
        ...theme.panel,
        borderRadius: px(Number(theme.panel.borderRadius ?? 0)),
      }}
    >
      {fieldsOf(data).map((field) => (
        <div
          key={field.label}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: px(SIZE.labelGap),
          }}
        >
          <div style={{ display: "flex", ...scaled(theme.label) }}>
            {field.label}
          </div>
          <div
            style={{
              display: "flex",
              wordBreak: "break-word",
              ...scaled(valueStyle(theme, field)),
            }}
          >
            {field.value}
          </div>
        </div>
      ))}
    </div>
  );

  const qr = (
    // eslint-disable-next-line @next/next/no-img-element -- next/og
    <img
      src={data.qrDataUrl}
      alt=""
      width={px(SIZE.qr)}
      height={px(SIZE.qr)}
      style={{ borderRadius: px(SIZE.qrRadius), flexShrink: 0 }}
    />
  );

  const footer = [
    <div
      key="scan"
      style={{
        display: "flex",
        marginTop: beside ? 0 : px(SIZE.scanMargin),
        ...scaled(SCAN),
      }}
    >
      {scanText(data)}
    </div>,
    data.linkText && (
      <div key="link" style={{ display: "flex", ...scaled(LINK) }}>
        {data.linkText}
      </div>
    ),
    phone && (
      <div key="phone" style={{ display: "flex", ...scaled(PHONE) }}>
        {phone}
      </div>
    ),
    data.socials.length > 0 && (
      <div
        key="socials"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: beside ? "flex-start" : "center",
          gap: px(SIZE.chipGap),
          marginTop: px(SIZE.socialsMargin),
        }}
      >
        {data.socials.map((s) => (
          <div
            key={s.network}
            style={{
              display: "flex",
              gap: px(SIZE.chipInnerGap),
              padding: `${px(SIZE.chipPadY)}px ${px(SIZE.chipPadX)}px`,
              borderRadius: 999,
              border: `${SIZE.chipBorder}px solid currentColor`,
              ...scaled(CHIP),
            }}
          >
            <span style={{ opacity: 0.7 }}>{s.network}</span>
            <span>@{s.handle}</span>
          </div>
        ))}
      </div>
    ),
  ];

  /** The QR with its text below it, centered. */
  const qrStack = (style: CSSProperties = {}) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: px(SIZE.footerGap),
        flexShrink: 0,
        maxWidth: "100%",
        textAlign: "center",
        color: ink,
        ...style,
      }}
    >
      {qr}
      {footer}
    </div>
  );

  let content: ReactNode;
  if (arrangement === "columns") {
    content = (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: px(SIZE.columnGap),
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: px(SIZE.gap),
            width: layout.leftWidth,
            flexShrink: 0,
          }}
        >
          {header}
          {panel}
        </div>
        {qrStack({ width: layout.rightWidth })}
      </div>
    );
  } else {
    // A real element, not a fragment: next/og lays a fragment's children
    // out in a row.
    content = (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: px(SIZE.gap),
          width: "100%",
        }}
      >
        {header}
        {panel}
        {beside ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: px(SIZE.qrTextGap),
              maxWidth: "100%",
              flexShrink: 0,
              color: ink,
            }}
          >
            {qr}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: px(SIZE.footerGap),
                flexShrink: 1,
                minWidth: 0,
              }}
            >
              {footer}
            </div>
          </div>
        ) : (
          qrStack()
        )}
      </div>
    );
  }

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
            width={width}
            height={height}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width,
              height,
              objectFit: "cover",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: 0,
              left: 0,
              width,
              height,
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
          justifyContent: "center",
          width: "100%",
          height: "100%",
          padding: `${pad.y}px ${pad.x}px`,
        }}
      >
        {content}
      </div>
    </div>
  );
}
