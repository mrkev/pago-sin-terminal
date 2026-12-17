"use client";

import { CircleCheck, LoaderCircle } from "lucide-react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MOTIVOS, type Motivo, type ReportTarget } from "@/lib/report";

import { type ReportState, submitReport } from "./actions";

export function ReportForm({ target }: { target: ReportTarget }) {
  const [state, action, pending] = useActionState<ReportState, FormData>(
    submitReport,
    { status: "idle" },
  );

  if (state.status === "sent") {
    return (
      <div
        role="status"
        className="mt-8 space-y-2 rounded-xl border bg-muted/40 p-5"
      >
        <CircleCheck className="size-6 text-green-600" aria-hidden />
        <p className="font-semibold">Gracias, recibimos tu reporte.</p>
        <p className="text-sm text-muted-foreground">
          Lo revisaremos y, si hace falta, desactivaremos la página. Si ya
          transferiste dinero por un fraude, comunícate con tu banco lo antes
          posible: ellos pueden intentar detener la transferencia.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="mt-8 space-y-6">
      {"slug" in target ? (
        <input type="hidden" name="slug" value={target.slug} />
      ) : (
        <input type="hidden" name="cuenta" value={target.cuenta} />
      )}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">¿Qué pasó?</legend>
        {(Object.keys(MOTIVOS) as Motivo[]).map((motivo) => (
          <label
            key={motivo}
            className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm has-checked:border-primary has-checked:ring-1 has-checked:ring-primary"
          >
            <input
              type="radio"
              name="motivo"
              value={motivo}
              required
              className="accent-primary"
            />
            {MOTIVOS[motivo]}
          </label>
        ))}
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="detalle">
          Cuéntanos más{" "}
          <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <textarea
          id="detalle"
          name="detalle"
          rows={4}
          maxLength={1000}
          placeholder="Por ejemplo: dónde viste el enlace y a quién suplanta"
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="contacto">
          Tu correo o teléfono{" "}
          <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Input
          id="contacto"
          name="contacto"
          maxLength={200}
          autoComplete="email"
        />
        <p className="text-sm text-muted-foreground">
          Solo para preguntarte más detalles si hace falta.
        </p>
      </div>

      {/* Hidden from people; bots that fill every field fill this too. */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Sitio web
          <input name="sitio" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <LoaderCircle className="animate-spin" />}
        Enviar reporte
      </Button>
    </form>
  );
}
