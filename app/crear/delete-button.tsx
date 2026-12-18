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

import type { DeleteResult } from "./actions";

/**
 * A quiet button that opens a confirmation dialog for something that can't
 * be undone. The user types `confirmText` to enable the delete.
 */
export function DeleteButton({
  label,
  title,
  consequences,
  confirmText,
  onDelete,
  onDeleted,
  done,
}: {
  label: string;
  title: string;
  /** What will happen, one item per line. */
  consequences: React.ReactNode[];
  confirmText: string;
  onDelete: () => Promise<DeleteResult>;
  /** Runs after a successful delete, before the done message shows. */
  onDeleted?: () => void;
  /** The message after deleting, and where its button goes. */
  done: { title: string; description: string; action: string; href: string };
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [pending, startTransition] = useTransition();
  const inputId = useId();

  const confirmed = typed.trim().toLowerCase() === confirmText;

  function confirm() {
    setError(null);
    startTransition(async () => {
      const result = await onDelete();
      if (result.ok) {
        onDeleted?.();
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
        {label}
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          // Once deleted, the only way out is the done button.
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
                <DialogTitle>{done.title}</DialogTitle>
                <DialogDescription>{done.description}</DialogDescription>
              </DialogHeader>
              <Button
                onClick={() =>
                  // A full load, so nothing stale lingers.
                  window.location.assign(done.href)
                }
              >
                {done.action}
              </Button>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>No se puede deshacer.</DialogDescription>
              </DialogHeader>
              <ul className="list-disc space-y-1.5 pl-5 text-sm">
                {consequences.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
              <div className="space-y-2">
                <Label htmlFor={inputId}>
                  Para confirmar, escribe <strong>{confirmText}</strong>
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
                {label}
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
