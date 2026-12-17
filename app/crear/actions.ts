"use server";

import { redirect } from "next/navigation";

import {
  BRANDING_BUCKET,
  type BrandingKind,
  isOwnedBrandingPath,
} from "@/lib/branding";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import {
  type EditorForm,
  formToPageRow,
  savedPageFormSchema,
} from "@/lib/saved-page";

export type SaveResult =
  | { ok: true; slug: string }
  | { ok: false; field?: keyof EditorForm; message: string };

/** Creates or updates the signed-in user's page. */
export async function savePage(input: unknown): Promise<SaveResult> {
  // The client validates too, but never trust it.
  const parsed = savedPageFormSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      field: issue?.path[0] as keyof EditorForm | undefined,
      message: issue?.message ?? "Revisa los datos.",
    };
  }

  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Tu sesión terminó. Vuelve a iniciar sesión.",
    };
  }

  // Images must be ones this user uploaded (the database checks this too).
  for (const kind of ["logo", "fondo"] as BrandingKind[]) {
    const path = parsed.data[kind];
    if (path && !isOwnedBrandingPath(path, user.id, kind)) {
      return { ok: false, field: kind, message: "Vuelve a subir esta imagen." };
    }
  }

  const supabase = await createClient();
  const { data: previous } = await supabase
    .from("pages")
    .select("logo_path, fondo_path")
    .eq("owner_id", user.id)
    .maybeSingle();

  // RLS limits this to the user's own row; owner_id is unique, so this
  // creates the page the first time and updates it after.
  const { error } = await supabase
    .from("pages")
    .upsert(formToPageRow(parsed.data, user.id), { onConflict: "owner_id" });

  if (error) {
    if (error.code === "23505" && error.message.includes("pages_slug_key")) {
      return {
        ok: false,
        field: "slug",
        message: "Ese enlace ya lo está usando alguien más.",
      };
    }
    // Someone else's old link: kept so their printed QRs never lead here.
    if (error.code === "23505" && error.message.includes("slug_retired")) {
      return {
        ok: false,
        field: "slug",
        message: "Ese enlace ya lo usó alguien más. Elige otro.",
      };
    }
    console.error("savePage failed", error);
    return { ok: false, message: "No pudimos guardar. Intenta de nuevo." };
  }

  // Remove images this save replaced or removed. Best effort: a leftover
  // file is harmless, so don't fail the save over it.
  const replaced = [
    previous?.logo_path !== parsed.data.logo && previous?.logo_path,
    previous?.fondo_path !== parsed.data.fondo && previous?.fondo_path,
  ].filter((path): path is string => Boolean(path));
  if (replaced.length > 0) {
    const { error: removeError } = await supabase.storage
      .from(BRANDING_BUCKET)
      .remove(replaced);
    if (removeError) console.error("Removing old images failed", removeError);
  }

  return { ok: true, slug: parsed.data.slug };
}

export type DeleteResult = { ok: true } | { ok: false; message: string };

/**
 * Deletes the signed-in user's account: their images, then the account
 * (the page goes with it and its link stays reserved), then the session.
 */
export async function deleteAccount(): Promise<DeleteResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/crear");

  const supabase = await createClient();
  const failed: DeleteResult = {
    ok: false,
    message: "No pudimos borrar tu cuenta. Intenta de nuevo.",
  };

  // Images are public files; don't leave them behind.
  const bucket = supabase.storage.from(BRANDING_BUCKET);
  const { data: files, error: listError } = await bucket.list(user.id);
  if (listError) {
    console.error("Listing images failed", listError);
    return failed;
  }
  if (files.length > 0) {
    const { error } = await bucket.remove(
      files.map((file) => `${user.id}/${file.name}`),
    );
    if (error) {
      console.error("Removing images failed", error);
      return failed;
    }
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("delete_my_account failed", error);
    return failed;
  }
  // The user is gone; just clear this browser's session cookies.
  await supabase.auth.signOut({ scope: "local" });
  return { ok: true };
}
