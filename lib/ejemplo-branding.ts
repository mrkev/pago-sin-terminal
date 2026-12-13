import { readFile } from "node:fs/promises";
import path from "node:path";

import { EJEMPLO_PAGE } from "./ejemplos";

/**
 * The example's logo and photo as data URLs, for images drawn at build
 * time (next/og needs absolute or data URLs, and the site may not be
 * deployed yet).
 */
export async function ejemploBranding(): Promise<{
  logoUrl: string;
  fondoUrl: string;
}> {
  const [logoUrl, fondoUrl] = await Promise.all(
    [EJEMPLO_PAGE.logoUrl, EJEMPLO_PAGE.fondoUrl].map(async (url) => {
      const file = await readFile(path.join(process.cwd(), "public", url));
      const type = url.endsWith(".png") ? "image/png" : "image/jpeg";
      return `data:${type};base64,${file.toString("base64")}`;
    }),
  );
  return { logoUrl, fondoUrl };
}
