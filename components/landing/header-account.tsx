"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

/**
 * The landing header's account links: "Iniciar sesión" and "Crear mi
 * página", or "Mi página" once signed in. Checked in the browser so the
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
    // Fires right away with the current session, then on every change.
    const { data } = createClient().auth.onAuthStateChange((_event, session) =>
      setSignedIn(session !== null),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  if (signedIn) {
    return (
      <Button asChild size="sm">
        <Link href={editorHref}>Mi página</Link>
      </Button>
    );
  }
  return (
    <>
      <Button asChild variant="ghost" size="sm">
        <Link href={signInHref}>
          <span className="sm:hidden">Entrar</span>
          <span className="hidden sm:inline">Iniciar sesión</span>
        </Link>
      </Button>
      <Button asChild size="sm">
        <Link href={editorHref}>Crear mi página</Link>
      </Button>
    </>
  );
}
