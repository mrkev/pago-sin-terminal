import * as z from "zod";

/** Where payers report a page: /reportar?slug=… or /reportar?c=<cuenta>. */
export const REPORT_PATH = "/reportar";

export type ReportTarget = { slug: string } | { cuenta: string };

export function reportPath(target: ReportTarget): string {
  const params: Record<string, string> =
    "slug" in target ? { slug: target.slug } : { c: target.cuenta };
  return `${REPORT_PATH}?${new URLSearchParams(params)}`;
}

export const MOTIVOS = {
  fraude: "Me pidieron transferir y era un fraude",
  suplantacion: "Se hace pasar por otra persona o negocio",
  otro: "Otro motivo",
} as const;

export type Motivo = keyof typeof MOTIVOS;

export const reportSchema = z
  .object({
    slug: z.string().optional(),
    cuenta: z
      .string()
      .regex(/^(\d{16}|\d{18})$/)
      .optional(),
    motivo: z.enum(Object.keys(MOTIVOS) as [Motivo, ...Motivo[]], {
      message: "Elige un motivo",
    }),
    detalle: z.string().trim().max(1000, { message: "Máximo 1000 caracteres" }),
    contacto: z.string().trim().max(200, { message: "Máximo 200 caracteres" }),
    // Hidden from people; bots that fill every field fill this too.
    sitio: z.string().max(0),
  })
  .refine((r) => r.slug || r.cuenta, { message: "Falta qué reportar" });

export type ReportForm = z.input<typeof reportSchema>;
