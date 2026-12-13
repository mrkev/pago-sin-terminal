import { ejemploBranding } from "@/lib/ejemplo-branding";
import { EJEMPLO_PAGE } from "@/lib/ejemplos";

import { linkPreviewData, previewImageResponse } from "../render";

/**
 * The link preview of the example page (/cafe-ejemplar). Drawn at build
 * time: the example never changes between deploys.
 */
export const dynamic = "force-static";

export async function GET() {
  return previewImageResponse(
    { ...linkPreviewData(EJEMPLO_PAGE), ...(await ejemploBranding()) },
    "public, max-age=86400",
  );
}
