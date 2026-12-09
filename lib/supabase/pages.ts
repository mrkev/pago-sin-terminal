import { createClient } from "./server";

/**
 * A saved page by its short link, with only what the public page shows,
 * or null if there's none.
 */
export async function pageBySlug(slug: string) {
  // Cheap reject for anything that can't be a short link (favicon.ico, etc).
  if (!/^[a-z][a-z0-9-]{2,29}$/i.test(slug)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("page_by_slug", { p_slug: slug });
  if (error) throw error;
  return data[0] ?? null;
}
