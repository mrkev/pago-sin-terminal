"use client";

import { Lock } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";

/** One collapsible section of the editor. */
export function EditorSection({
  value,
  title,
  description,
  locked = false,
  optional = false,
  children,
}: {
  value: string;
  title: string;
  description: string;
  /** Needs an account; shows a badge and a sign-up prompt. */
  locked?: boolean;
  /** Free but not needed; shows an "Opcional" badge. */
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <AccordionItem value={value} className="rounded-xl border last:border-b">
      <AccordionTrigger className="items-center px-4 py-3 hover:no-underline">
        <div className="flex flex-1 items-center justify-between gap-3">
          <div>
            <div className="text-base font-medium">{title}</div>
            <div className="text-xs font-normal text-muted-foreground">
              {description}
            </div>
          </div>
          <Badge locked={locked} optional={optional} />
        </div>
      </AccordionTrigger>
      <AccordionContent className="space-y-6 px-4 pt-2 pb-4">
        {locked ? <LockedContent>{children}</LockedContent> : children}
      </AccordionContent>
    </AccordionItem>
  );
}

/**
 * A titled part of a section, for when only part of it needs an account
 * or is optional.
 */
export function EditorSubsection({
  title,
  description,
  locked = false,
  optional = false,
  children,
}: {
  title: string;
  description: string;
  locked?: boolean;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 border-t pt-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Badge locked={locked} optional={optional} />
      </div>
      {locked ? <LockedContent>{children}</LockedContent> : children}
    </section>
  );
}

/** "Con cuenta" if it needs an account, else "Opcional" if it's optional. */
function Badge({ locked, optional }: { locked: boolean; optional: boolean }) {
  if (!locked && !optional) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
      {locked && <Lock className="size-3" aria-hidden />}
      {locked ? "Con cuenta" : "Opcional"}
    </span>
  );
}

/**
 * Shows what a locked section offers, non-interactive. Signed out, it
 * prompts to sign up or log in; signed in, it says the feature is coming.
 */
function LockedContent({ children }: { children: React.ReactNode }) {
  const { user, openSignIn } = useAuth();

  return (
    <>
      <div
        inert
        className="pointer-events-none space-y-4 opacity-60 select-none"
      >
        {children}
      </div>
      {user ? (
        <p className="rounded-lg bg-muted/60 p-4 text-center text-sm">
          Muy pronto. Ya tienes cuenta, así que lo verás aquí en cuanto esté
          listo.
        </p>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-lg bg-muted/60 p-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-sm">Crea una cuenta para desbloquear esto.</p>
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => openSignIn("signup")}
            >
              Crear cuenta
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => openSignIn("login")}
            >
              Iniciar sesión
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
