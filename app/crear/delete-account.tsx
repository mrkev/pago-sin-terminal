"use client";

import { LoaderCircle, Trash2 } from "lucide-react";
import { useId, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { deleteAccount } from "./actions";

/** What to type to confirm when there's no saved page to name. */
const CONFIRM_WORD = "borrar";

/**
 * "Borrar mi cuenta": a confirmation dialog that deletes the account and
 * everything in it. The user types their link (or "borrar") to confirm.
 */
export function DeleteAccount({
  slug,
  host,
  onDeleted,
}: {
  /** The saved page's link, if any. */
  slug?: string;
  host: string;
  /** Clears what this browser keeps (the editor draft). */
  onDeleted: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [pending, startTransition] = useTransition();
  const inputId = useId();

  const expected = slug ?? CONFIRM_WORD;
  const confirmed = typed.trim().toLowerCase() === expected;

  function confirm() {
    setError(null);
    startTransition(async () => {
      const result = await deleteAccount();
      if (result.ok) {
        onDeleted();
        setDeleted(true);
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <Trash2 />
        Borrar mi cuenta
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          // Once deleted, the only way out is to leave the editor.
          if (deleted || pending) return;
          setOpen(next);
          setTyped("");
          setError(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          {deleted ? (
            <>
              <DialogHeader>
                <DialogTitle>Borramos tu cuenta</DialogTitle>
                <DialogDescription>
                  Tu página, tus imágenes y tu cuenta ya no existen.
                </DialogDescription>
              </DialogHeader>
              <Button
                onClick={() =>
                  // A full load, so nothing of the old session lingers.
                  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                  window.location.assign("/")
                }
              >
                Ir al inicio
              </Button>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>¿Borrar tu cuenta?</DialogTitle>
                <DialogDescription>No se puede deshacer.</DialogDescription>
              </DialogHeader>
              <ul className="list-disc space-y-1.5 pl-5 text-sm">
                <li>Se borran tu página, tu logo, tu foto y tu cuenta.</li>
                {slug && (
                  <li>
                    {host}/{slug} dejará de funcionar, y también los QR que
                    imprimiste o compartiste. Nadie más podrá usar ese enlace.
                  </li>
                )}
                <li>
                  Los enlaces gratuitos que creaste sin cuenta siguen
                  funcionando: sus datos van en el enlace.
                </li>
              </ul>
              <div className="space-y-2">
                <Label htmlFor={inputId}>
                  Para confirmar, escribe <strong>{expected}</strong>
                </Label>
                <Input
                  id={inputId}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="none"
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button
                variant="destructive"
                disabled={!confirmed || pending}
                onClick={confirm}
              >
                {pending && <LoaderCircle className="animate-spin" />}
                Borrar mi cuenta
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
