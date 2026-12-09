import sharp from "sharp";

import { type BrandingKind, brandingUrl } from "./branding";

/**
 * A stored image in a form next/og can draw, or undefined if there's none
 * or it can't be loaded. That's its public URL, except for WebP, which
 * next/og can't draw (older uploads used it): those are converted here
 * and passed as a data URL.
 */
export async function drawableBrandingImage(
  path: string | null | undefined,
  kind: BrandingKind,
): Promise<string | undefined> {
  if (!path) return undefined;
  const url = brandingUrl(path);
  if (!path.endsWith(".webp")) return url;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} for ${path}`);
    const image = sharp(Buffer.from(await response.arrayBuffer()));
    // Logos can have transparency; photos don't, and JPEG is much smaller.
    const [type, data] =
      kind === "logo"
        ? ["image/png", await image.png().toBuffer()]
        : ["image/jpeg", await image.jpeg({ quality: 85 }).toBuffer()];
    return `data:${type};base64,${data.toString("base64")}`;
  } catch (error) {
    // Better an image without it than no image.
    console.error(error);
    return undefined;
  }
}
