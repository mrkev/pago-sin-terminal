import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthProvider } from "@/components/auth/auth-provider";
import { pageRowToForm } from "@/lib/saved-page";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

import { Editor, type PageStats } from "./editor";

export const metadata: Metadata = {
  title: "Crea tu página",
  description:
    "Crea tu código QR y tu enlace para compartir tu CLABE, con el look de tu negocio.",
  alternates: { canonical: "/crear" },
};

/**
 * The page editor. `?entrar` opens the sign-in dialog (`?entrar=registro`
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
  const [savedPage, stats] = user
    ? await Promise.all([loadSavedPage(user.id), loadStats()])
    : [null, null];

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
      {/* Remount on sign in/out so the form starts from the right data. */}
      <Editor key={user?.id ?? "anon"} savedPage={savedPage} stats={stats} />
    </AuthProvider>
  );
}

/** The user's page, if they've saved one. RLS also limits it to them. */
async function loadSavedPage(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pages")
    .select("*")
    .eq("owner_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ? pageRowToForm(data) : null;
}

/** Views of the user's page and whether it was taken down; null if none. */
async function loadStats(): Promise<PageStats | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_page_stats");
  // Stats are extra: the editor works without them.
  if (error) console.error("my_page_stats failed", error);
  const row = data?.[0];
  return row
    ? { views7d: row.views_7d, views30d: row.views_30d, disabled: row.disabled }
    : null;
}
