import type { CSSProperties } from "react";

import type { Estilo } from "@/lib/estilos";
import { PREVIEW_HEIGHT, PREVIEW_WIDTH } from "@/lib/page-preview";

import { THEMES } from "../historia/story-image";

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

/** Scales a theme's font size (made for 1080-wide stories). */
function scaled(style: CSSProperties, k: number): CSSProperties {
  return { ...style, fontSize: Math.round(Number(style.fontSize) * k) };
}

/** Long headings get smaller so they fit in two lines. */
function titleScale(title: string): number {
  if (title.length <= 16) return 0.8;
  if (title.length <= 28) return 0.62;
  return 0.48;
}

/**
 * A 1200×630 link preview of a payment page, for next/og. Everything is
 * centered: some apps crop previews to a square.
 */
export function PreviewImage({ data }: { data: PreviewData }) {
  const theme = THEMES[data.estilo];
  const overPhoto = Boolean(data.fondoUrl);
  // The heading, else the name; then the name isn't repeated below.
  const heading = data.titulo || data.nombre;

  const fields = [
    data.titulo && data.nombre && { label: "Nombre", value: data.nombre },
    data.bank && { label: "Banco", value: data.bank },
    { label: data.cuentaLabel, value: data.cuenta, mono: true },
  ].filter(Boolean) as { label: string; value: string; mono?: boolean }[];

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
          justifyContent: "center",
          gap: 24,
          width: "100%",
          height: "100%",
          padding: "40px 64px",
        }}
      >
        {data.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- next/og
          <img
            src={data.logoUrl}
            alt=""
            height={88}
            style={{ maxWidth: 420, objectFit: "contain" }}
          />
        )}
        {heading && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              textAlign: "center",
              color: theme.headerColor,
              ...scaled(theme.title, titleScale(heading)),
              ...(overPhoto ? { color: "#ffffff" } : {}),
            }}
          >
            {heading}
          </div>
        )}
        <div
          style={{
            display: "flex",
            padding: "6px 26px",
            borderRadius: 999,
            ...scaled(theme.pill, 0.72),
            ...(overPhoto ? { color: "#ffffff" } : {}),
          }}
        >
          Transferencia bancaria
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "20px 64px",
            padding: "26px 48px",
            ...theme.panel,
          }}
        >
          {fields.map((field) => (
            <div
              key={field.label}
              style={{ display: "flex", flexDirection: "column", gap: 4 }}
            >
              <div style={{ display: "flex", ...scaled(theme.label, 0.72) }}>
                {field.label}
              </div>
              <div
                style={{
                  display: "flex",
                  ...scaled(theme.value, 0.72),
                  ...(field.mono ? theme.mono : {}),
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
