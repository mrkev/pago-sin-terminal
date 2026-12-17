"use server";

import { reportSchema } from "@/lib/report";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type ReportState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "error"; message: string };

/** Files a report about a payment page. */
export async function submitReport(
  _prev: ReportState,
  formData: FormData,
): Promise<ReportState> {
  const parsed = reportSchema.safeParse({
    slug: formData.get("slug") || undefined,
    cuenta: formData.get("cuenta") || undefined,
    motivo: formData.get("motivo") ?? undefined,
    detalle: formData.get("detalle") ?? "",
    contacto: formData.get("contacto") ?? "",
    sitio: formData.get("sitio") ?? "",
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    // The hidden field only bots fill: act as if it worked.
    if (issue?.path[0] === "sitio") return { status: "sent" };
    return { status: "error", message: issue?.message ?? "Revisa los datos." };
  }
  if (!isSupabaseConfigured) {
    return { status: "error", message: "No pudimos enviar tu reporte." };
  }

  const r = parsed.data;
  const supabase = await createClient();
  const { data: accepted, error } = await supabase.rpc("report_link", {
    p_motivo: r.motivo,
    p_slug: r.slug,
    p_cuenta: r.slug ? undefined : r.cuenta,
    p_detalle: r.detalle,
    p_contacto: r.contacto,
  });
  if (error || !accepted) {
    if (error) console.error("report_link failed", error);
    return {
      status: "error",
      message: "No pudimos enviar tu reporte. Intenta de nuevo en un rato.",
    };
  }
  console.warn(`New report (${r.motivo}) for ${r.slug ?? "a free link"}`);
  return { status: "sent" };
}
