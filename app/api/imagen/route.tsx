import { type NextRequest, NextResponse } from "next/server";

import { parsePaymentPage } from "@/lib/payment-page";
import { isSocialFormat } from "@/lib/social-images";
import { linkDisabled } from "@/lib/supabase/pages";

import { linkSocialData, savedPageData, socialImageResponse } from "./render";

/**
 * An image of a payment page to post on social media, in one of the
 * formats (lib/social-images.ts): story, post, square or landscape.
 *
 *   /api/imagen?slug=<slug>&formato=…          a saved page
 *   /api/imagen?c=<cuenta>&t=…&n=…&formato=…   a free link (same params as /c/…)
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const origin = request.nextUrl.origin;
  const slug = params.get("slug");
  const formato = params.get("formato") ?? "historia";

  if (!isSocialFormat(formato)) return notFound();
  const data = slug
    ? await savedPageData(slug, origin)
    : await linkData(params, origin);
  if (!data) return notFound();

  return socialImageResponse(
    data,
    formato,
    // Free links encode all their data, so the image never changes (a
    // day, so a link taken down later stops showing). Saved pages can be
    // edited at any time.
    slug ? "no-store" : "public, max-age=86400",
  );
}

function notFound() {
  return NextResponse.json({ error: "Página no encontrada" }, { status: 404 });
}

async function linkData(params: URLSearchParams, origin: string) {
  const cuenta = params.get("c") ?? "";
  const result = parsePaymentPage(cuenta, Object.fromEntries(params));
  if (!result.success || (await linkDisabled({ cuenta }))) return null;
  return linkSocialData(result.data, origin);
}
