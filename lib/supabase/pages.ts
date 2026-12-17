import { isSupabaseConfigured } from "./env";
import { createClient } from "./server";

/** Anything that can't be a short link (favicon.ico, etc). */
const SLUG_SHAPE = /^[a-z][a-z0-9-]{2,29}$/i;

/**
 * A saved page by its short link, with only what the public page shows,
 * or null if there's none or it was taken down. An old link the owner
 * changed returns their page under its current slug.
 */
export async function pageBySlug(slug: string) {
  if (!isSupabaseConfigured || !SLUG_SHAPE.test(slug)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("page_by_slug", { p_slug: slug });
  if (error) throw error;
  return data[0] ?? null;
}

/**
 * Whether a link was taken down after reports: a saved page (by slug) or
 * a free link (by account number). Payers then see a warning instead.
 */
export async function linkDisabled(
  target: { slug: string } | { cuenta: string },
): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  if ("slug" in target && !SLUG_SHAPE.test(target.slug)) return false;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(
    "link_disabled",
    "slug" in target ? { p_slug: target.slug } : { p_cuenta: target.cuenta },
  );
  if (error) throw error;
  return data;
}
