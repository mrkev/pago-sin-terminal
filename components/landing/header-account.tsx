"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

import { TrackedLink } from "./tracked-link";

/**
 * The landing header's account links: "Iniciar sesión" and "Crear mi
 * página", or "Mis páginas" once signed in. Checked in the browser so the
 * landing page stays static; reads the session from cookies, no request.
 */
export function HeaderAccount({
  editorHref,
  signInHref,
}: {
  editorHref: string;
  signInHref: string;
}) {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    // Without Supabase (e.g. CI) there are no accounts to check.
    if (!isSupabaseConfigured) return;
    // Fires right away with the current session, then on every change.
    const { data } = createClient().auth.onAuthStateChange((_event, session) =>
      setSignedIn(session !== null),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  if (signedIn) {
    return (
      <Button asChild size="sm">
        <TrackedLink href={editorHref} cta="mi-pagina" lugar="header">
          Mis páginas
        </TrackedLink>
      </Button>
    );
  }
  return (
    <>
      <Button asChild variant="ghost" size="sm">
        <TrackedLink href={signInHref} cta="entrar" lugar="header">
          <span className="sm:hidden">Entrar</span>
          <span className="hidden sm:inline">Iniciar sesión</span>
        </TrackedLink>
      </Button>
      <Button asChild size="sm">
        <TrackedLink href={editorHref} cta="crear" lugar="header">
          Crear mi página
        </TrackedLink>
      </Button>
    </>
  );
}
