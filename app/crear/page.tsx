import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthProvider } from "@/components/auth/auth-provider";
import { MAX_PAGES, pageRowToForm } from "@/lib/saved-page";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

import { Editor, type PageStats } from "./editor";

export const metadata: Metadata = {
  title: "Crea tu página",
  description:
    "Crea tu código QR y tu enlace para compartir tu CLABE, con el look de tu negocio.",
  alternates: { canonical: "/crear" },
};

/**
 * The page editor. Signed in, it edits one of the user's pages at a time.
 * `?entrar` opens the sign-in dialog (`?entrar=registro`
 * in sign-up wording), for the landing page's sign-in links.
 */
export default async function CrearPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  const wantsSignIn = params.entrar !== undefined;
  // Already signed in: nothing to open.
  if (user && wantsSignIn) redirect("/crear");
  const pages = user ? await loadPages(user.id) : [];
  // `?pagina=<id>` picks a page; `?nueva` starts a new one (if there's
  // room). Otherwise, the first page.
  const wantsNew = params.nueva !== undefined && pages.length < MAX_PAGES;
  const requested = Number(params.pagina);
  const current = wantsNew
    ? null
    : (pages.find((p) => p.id === requested) ?? pages[0] ?? null);
  const stats = current ? await loadStats(current.id) : null;

  return (
    <AuthProvider
      user={user}
      linkFailed={params.auth_error !== undefined}
      signIn={
        wantsSignIn
          ? params.entrar === "registro"
            ? "signup"
            : "login"
          : undefined
      }
    >
      {/* Remount on sign in/out and on switching pages, so the form starts
          from the right data. */}
      <Editor
        key={`${user?.id ?? "anon"}:${current?.id ?? "nueva"}`}
        pages={pages.map((p) => ({
          id: p.id,
          slug: p.slug,
          label: p.titulo || p.slug,
        }))}
        page={current ? { id: current.id, form: pageRowToForm(current) } : null}
        stats={stats}
      />
    </AuthProvider>
  );
}

/** The user's pages, oldest first. RLS also limits them to the user. */
async function loadPages(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pages")
    .select("*")
    .eq("owner_id", userId)
    .order("created_at");
  if (error) throw error;
  return data;
}

/** A page's views and whether it was taken down; null if unavailable. */
async function loadStats(pageId: number): Promise<PageStats | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_page_stats");
  // Stats are extra: the editor works without them.
  if (error) console.error("my_page_stats failed", error);
  const row = data?.find((r) => r.page_id === pageId);
  return row
    ? { views7d: row.views_7d, views30d: row.views_30d, disabled: row.disabled }
    : null;
}
