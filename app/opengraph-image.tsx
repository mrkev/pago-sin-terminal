import { ImageResponse } from "next/og";

import { PREVIEW_HEIGHT, PREVIEW_WIDTH } from "@/lib/page-preview";

import { storyFonts } from "./api/historia/fonts";

const TAGLINE = "Crea una página y un código QR para compartir tu CLABE.";

export const alt = `CLABE.club: ${TAGLINE}`;
export const size = { width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT };
export const contentType = "image/png";

/**
 * The home page's link preview. Payment pages have their own (/api/og).
 * Generated at build time.
 */
export default async function Image() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 28,
        width: "100%",
        height: "100%",
        padding: 80,
        fontFamily: "Inter",
        background: "#f5f5f5",
        color: "#0a0a0a",
      }}
    >
      <div
        style={{
          display: "flex",
          padding: "8px 30px",
          borderRadius: 999,
          fontSize: 32,
          color: "#525252",
          backgroundColor: "rgba(0,0,0,0.06)",
        }}
      >
        Transferencia bancaria
      </div>
      <div style={{ display: "flex", fontSize: 128, fontWeight: 700 }}>
        CLABE.club
      </div>
      <div
        style={{
          display: "flex",
          maxWidth: 900,
          textAlign: "center",
          fontSize: 40,
          color: "#525252",
        }}
      >
        {TAGLINE}
      </div>
    </div>,
    {
      ...size,
      fonts: await storyFonts(
        "neutral",
        `CLABE.club Transferencia bancaria ${TAGLINE}`,
      ),
    },
  );
}
