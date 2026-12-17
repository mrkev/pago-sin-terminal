import { createServerClient } from "@supabase/ssr";

import type { Database } from "./database.types";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/**
 * Crawlers and link previews (WhatsApp, Facebook, X…) fetch pages too; they
 * aren't people looking at the page. Next's isBot misses some of these.
 */
const NOT_A_VISIT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|embedly|headless|lighthouse|curl|wget|python|node-fetch|axios/i;

/** Whether a request for a page is a person opening it. */
export function isVisit(headers: Headers): boolean {
  const ua = headers.get("user-agent") ?? "";
  if (!ua || NOT_A_VISIT.test(ua)) return false;
  // Prefetches aren't views.
  const purpose = headers.get("sec-purpose") ?? headers.get("purpose") ?? "";
  if (purpose.includes("prefetch")) return false;
  return !headers.has("next-router-prefetch");
}

/**
 * Counts a view of a saved page. Runs after the response (`after`), where
 * request APIs aren't available, so it takes the cookies read beforehand:
 * with them, the database can skip the owner's own views. Best effort.
 */
export async function recordPageView(
  slug: string,
  cookies: { name: string; value: string }[],
) {
  const supabase = createServerClient<Database>(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    { cookies: { getAll: () => cookies, setAll: () => {} } },
  );
  const { error } = await supabase.rpc("record_page_view", { p_slug: slug });
  if (error) console.error("record_page_view failed", error);
}
