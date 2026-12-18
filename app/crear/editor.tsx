"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  ExternalLink,
  Eye,
  ImageIcon,
  Images,
  Info,
  LoaderCircle,
  QrCode,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { type FieldErrors, useForm, useWatch } from "react-hook-form";

import { AccountButton } from "@/components/auth/account-button";
import { useAuth } from "@/components/auth/auth-provider";
import { PaymentCard } from "@/components/payment-card/payment-card";
import { ThemeToggle } from "@/components/theme-toggle";
import { Accordion } from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { BANKS } from "@/lib/banks";
import { brandingUrl } from "@/lib/branding";
import { COMMON_BANK_CODES, cuentaBankName, tipoCuenta } from "@/lib/cuenta";
import { DEFAULT_ESTILO, ESTILOS, ESTILO_INFO } from "@/lib/estilos";
import { formToLink, paymentPagePath } from "@/lib/payment-page";
import {
  EMPTY_EDITOR_FORM,
  type EditorForm,
  anonEditorSchema,
  editorSnapshot,
  savedPageFormSchema,
} from "@/lib/saved-page";
import { suggestSlug, toSlugInput } from "@/lib/slug";
import {
  SOCIAL_FORMATS,
  type SocialFormat,
  linkSocialImagePath,
  savedSocialImagePath,
} from "@/lib/social-images";
import { SOCIALS, SOCIAL_INFO, normalizeHandle } from "@/lib/socials";
import { cn } from "@/lib/utils";
import { normalizeMxPhone } from "@/lib/whatsapp";
import { linkSignPath, savedSignPath } from "@/lib/letrero";
import { trackEvent } from "@/lib/track";

import { BrandingField } from "./branding-field";
import { deleteAccount, deletePage, savePage } from "./actions";
import { DeleteButton } from "./delete-button";
import { type PageSummary, PageSwitcher } from "./page-switcher";
import { EditorSection, EditorSubsection } from "./editor-section";
import { QrPanel, SocialImagesPanel } from "./outputs";

const ALL_BANKS = Object.entries(BANKS).sort(([, a], [, b]) =>
  a.localeCompare(b, "es"),
);

const DRAFT_KEY = "clabe-club:draft";

function loadDraft(): EditorForm | null {
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
    if (!raw || typeof raw !== "object") return null;
    // Only take known string fields; ignore anything else stored there.
    const draft = { ...EMPTY_EDITOR_FORM };
    for (const key of Object.keys(EMPTY_EDITOR_FORM) as (keyof EditorForm)[]) {
      if (typeof raw[key] === "string")
        Object.assign(draft, { [key]: raw[key] });
    }
    if (!ESTILOS.includes(draft.estilo)) draft.estilo = DEFAULT_ESTILO;
    return draft;
  } catch {
    // Storage can be unavailable (private mode, blocked site data).
    return null;
  }
}

function saveDraft(values: Partial<EditorForm>) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(values));
  } catch {
    // Same as above: a draft is a convenience, not a requirement.
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** The saved page's recent views, and whether it was taken down. */
export type PageStats = {
  views7d: number;
  views30d: number;
  disabled: boolean;
};

function visitas(n: number) {
  return `${n.toLocaleString("es-MX")} ${n === 1 ? "visita" : "visitas"}`;
}

/**
 * Which section each field lives in, to open it when it has an error. In
 * the order they appear, so the first error shown is the first on screen.
 */
const FIELD_SECTION: Record<keyof EditorForm, string> = {
  titulo: "datos",
  cuenta: "datos",
  banco: "datos",
  nombre: "datos",
  estilo: "estilo",
  logo: "estilo",
  fondo: "estilo",
  whatsapp: "comprobante",
  instagram: "redes",
  tiktok: "redes",
  facebook: "redes",
  slug: "enlace",
};

const FIELD_ORDER = Object.keys(FIELD_SECTION) as (keyof EditorForm)[];

/** The URL of each social image size. */
function imagePathsFor(path: (format: SocialFormat) => string) {
  return Object.fromEntries(SOCIAL_FORMATS.map((f) => [f, path(f)])) as Record<
    SocialFormat,
    string
  >;
}

const noopSubscribe = () => () => {};

/**
 * The page editor, at /crear. Signed out, it builds a free link that
 * carries the data. Signed in, it edits one of the account's pages (or a
 * new one), each served at its own short link.
 */
export function Editor({
  pages,
  page,
  stats,
}: {
  /** The signed-in user's pages, for the switcher. */
  pages: PageSummary[];
  /** The saved page being edited; null for a new one. */
  page: { id: number; form: EditorForm } | null;
  stats: PageStats | null;
}) {
  const { user } = useAuth();
  const savedPage = page?.form ?? null;
  const form = useForm<EditorForm>({
    resolver: zodResolver(user ? savedPageFormSchema : anonEditorSchema),
    defaultValues: savedPage ?? EMPTY_EDITOR_FORM,
  });
  const values = useWatch({ control: form.control });

  // Signed in: what's saved, and whether the form has changed since.
  const [saved, setSaved] = useState(
    page
      ? {
          id: page.id,
          slug: page.form.slug,
          logo: page.form.logo,
          fondo: page.form.fondo,
          snapshot: editorSnapshot(page.form),
        }
      : null,
  );
  // The switcher's list, kept current as this page is saved.
  const [pageList, setPageList] = useState(pages);
  // Once deleted, stop keeping a draft of the account's data.
  const [deleted, setDeleted] = useState(false);

  // Keep a draft of a new page in this browser so nothing is lost when,
  // for example, a sign-in link opens the editor in a new tab. Restore runs
  // first, before the save below overwrites the stored draft. Saved pages
  // live in the account; their edits aren't drafted.
  useEffect(() => {
    if (savedPage) return;
    const draft = loadDraft();
    if (draft) form.reset(draft);
  }, [form, savedPage]);
  const drafting = saved === null && !deleted;
  useEffect(() => {
    if (drafting) saveDraft(values);
  }, [values, drafting]);

  const host = useSyncExternalStore(
    noopSubscribe,
    () => window.location.host,
    () => "clabe.vercel.app",
  );

  const [saveError, setSaveError] = useState<string | null>(null);
  const hasUnsavedChanges =
    saved !== null && editorSnapshot(values) !== saved.snapshot;
  const cuenta = values.cuenta ?? "";
  const tipo = tipoCuenta(cuenta);
  const bank = cuentaBankName(cuenta, values.banco);

  // The open output dialog, with what it shows: generated from the values
  // at the moment it was opened, so it can't go stale while open.
  const [output, setOutput] = useState<{
    kind: "qr" | "imagenes";
    pagePath: string;
    signPath: string;
    imagePaths: Record<SocialFormat, string>;
    titulo?: string;
    saved: boolean;
  } | null>(null);

  // One section open at a time ("" for none), starting with the essentials.
  const [openSection, setOpenSection] = useState("datos");

  /** Opens the section of the first of these fields and focuses it. */
  function showField(fields: (keyof EditorForm)[]) {
    const field = FIELD_ORDER.find((f) => fields.includes(f));
    if (!field) return;
    setOpenSection(FIELD_SECTION[field]);
    requestAnimationFrame(() => form.setFocus(field));
  }

  /** Saves the page (signed in). Returns its slug, or null on failure. */
  async function save(data: EditorForm): Promise<string | null> {
    setSaveError(null);
    const result = await savePage(data, saved?.id);
    if (result.ok) {
      trackEvent("Page saved", { primera: !saved, estilo: data.estilo });
      const summary = {
        id: result.id,
        slug: result.slug,
        label: data.titulo || result.slug,
      };
      if (!saved) {
        // A new page now has an id: put it in the address (without
        // reloading) so a refresh opens it, and stop drafting it.
        window.history.replaceState(null, "", `/crear?pagina=${result.id}`);
        clearDraft();
        setPageList((list) => [...list, summary]);
      } else {
        setPageList((list) =>
          list.map((p) => (p.id === result.id ? summary : p)),
        );
      }
      setSaved({
        id: result.id,
        slug: result.slug,
        logo: data.logo,
        fondo: data.fondo,
        snapshot: editorSnapshot(data),
      });
      return result.slug;
    }
    if (result.field) {
      form.setError(result.field, { message: result.message });
      showField([result.field]);
    } else {
      setSaveError(result.message);
    }
    return null;
  }

  /**
   * Validates, then opens an output. Signed in, saves pending changes
   * first so what's shared is current; signed out, uses the free link.
   */
  function openOutput(kind: "qr" | "imagenes") {
    return form.handleSubmit(async (data) => {
      if (!user) {
        const link = formToLink(data);
        trackEvent("Output opened", { kind, cuenta: false });
        setOutput({
          kind,
          pagePath: paymentPagePath(link),
          signPath: linkSignPath(link),
          imagePaths: imagePathsFor((f) => linkSocialImagePath(link, f)),
          titulo: data.titulo || undefined,
          saved: false,
        });
        return;
      }
      const slug = saved && !hasUnsavedChanges ? saved.slug : await save(data);
      if (!slug) return;
      trackEvent("Output opened", { kind, cuenta: true });
      // Saved pages change; a fresh URL avoids a stale cached image.
      const version = Date.now();
      setOutput({
        kind,
        pagePath: `/${slug}`,
        signPath: savedSignPath(slug),
        imagePaths: imagePathsFor(
          (f) => `${savedSocialImagePath(slug, f)}&v=${version}`,
        ),
        titulo: data.titulo || undefined,
        saved: true,
      });
    }, onInvalid)();
  }

  async function onSubmit(data: EditorForm) {
    // Enter in the form: save when signed in, QR when not.
    if (user) await save(data);
    else await openOutput("qr");
  }

  // Errors can be in a collapsed section: open it and focus the field.
  function onInvalid(errors: FieldErrors<EditorForm>) {
    showField(Object.keys(errors) as (keyof EditorForm)[]);
  }

  function fillExampleData() {
    form.setValue("titulo", "Café Ejemplar");
    form.setValue("cuenta", "012180000000000002");
    form.setValue("nombre", "Kevin Chavez");
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            <Link href="/">CLABE.club</Link>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ingresa la información que incluirá la página de tu cuenta
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <AccountButton />
          <ThemeToggle />
        </div>
      </header>

      {user && pageList.length > 0 && (
        <PageSwitcher
          pages={pageList}
          currentId={saved?.id ?? null}
          hasUnsavedChanges={hasUnsavedChanges}
        />
      )}

      {stats?.disabled && (
        <Alert variant="destructive" className="mb-6">
          <ShieldAlert aria-hidden />
          <AlertTitle>Tu página está desactivada</AlertTitle>
          <AlertDescription>
            La desactivamos después de recibir reportes. Quien la abra ve un
            aviso en lugar de tus datos.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-12">
        <Form {...form}>
          <form
            id="payment-form"
            onSubmit={form.handleSubmit(onSubmit, onInvalid)}
            className="lg:col-start-1 lg:row-start-1"
          >
            <Accordion
              type="single"
              collapsible
              value={openSection}
              onValueChange={setOpenSection}
              className="space-y-3"
            >
              <EditorSection value="datos" title="Datos de pago">
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={fillExampleData}
                  >
                    Llenar con ejemplo
                  </Button>
                </div>

                <FormField
                  control={form.control}
                  name="titulo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Encabezado{" "}
                        <span className="font-normal text-muted-foreground">
                          (opcional)
                        </span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ej. Café Ejemplar"
                          maxLength={60}
                          autoComplete="organization"
                          enterKeyHint="next"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        El nombre de tu negocio o cualquier título.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="cuenta"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>CLABE o tarjeta de débito</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="18 o 16 dígitos"
                          inputMode="numeric"
                          autoComplete="off"
                          enterKeyHint="next"
                          {...field}
                          // Accept pasted numbers with spaces or dashes.
                          onChange={(e) =>
                            field.onChange(
                              e.target.value.replace(/\D/g, "").slice(0, 18),
                            )
                          }
                        />
                      </FormControl>
                      <FormDescription>
                        {tipo === "clabe"
                          ? `CLABE${bank ? ` · ${bank}` : ""}`
                          : tipo === "tarjeta"
                            ? "Tarjeta de débito"
                            : "CLABE de 18 dígitos o tarjeta de débito de 16"}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {tipo === "tarjeta" && (
                  <FormField
                    control={form.control}
                    name="banco"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Banco de tu tarjeta</FormLabel>
                        <FormControl>
                          <select
                            className={cn(
                              "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm",
                              !field.value && "text-muted-foreground",
                            )}
                            {...field}
                          >
                            <option value="" disabled>
                              Elige tu banco
                            </option>
                            <optgroup label="Más comunes">
                              {COMMON_BANK_CODES.map((code) => (
                                <option key={code} value={code}>
                                  {BANKS[code]}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Todos">
                              {ALL_BANKS.map(([code, name]) => (
                                <option key={code} value={code}>
                                  {name}
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        </FormControl>
                        <FormDescription>
                          Quien te pague lo necesita para transferir a una
                          tarjeta
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="nombre"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre del beneficiario</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Como aparece en tu banco"
                          maxLength={80}
                          autoComplete="name"
                          enterKeyHint="done"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>Máximo 80 caracteres</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </EditorSection>

              <EditorSection value="estilo" title="Estilo">
                <FormField
                  control={form.control}
                  name="estilo"
                  render={({ field }) => (
                    <FormItem>
                      <fieldset>
                        <legend className="sr-only">Estilo</legend>
                        <div className="grid grid-cols-3 gap-2">
                          {ESTILOS.map((estilo) => (
                            <label
                              key={estilo}
                              className="cursor-pointer rounded-lg border p-2 text-center text-sm transition-colors hover:bg-accent has-checked:border-primary has-checked:ring-2 has-checked:ring-primary has-focus-visible:ring-2 has-focus-visible:ring-ring"
                            >
                              <input
                                type="radio"
                                name={field.name}
                                value={estilo}
                                checked={field.value === estilo}
                                onChange={() => field.onChange(estilo)}
                                className="sr-only"
                              />
                              <span
                                aria-hidden
                                className="mb-2 block h-10 rounded-md border"
                                style={{
                                  background: ESTILO_INFO[estilo].swatch,
                                }}
                              />
                              {ESTILO_INFO[estilo].label}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    </FormItem>
                  )}
                />

                <EditorSubsection
                  title="Tu marca"
                  locked={!user}
                  optional={!!user}
                >
                  {user ? (
                    <div className="grid grid-cols-2 gap-3">
                      {(["logo", "fondo"] as const).map((kind) => (
                        <FormField
                          key={kind}
                          control={form.control}
                          name={kind}
                          render={({ field }) => (
                            <FormItem>
                              <BrandingField
                                kind={kind}
                                label={
                                  kind === "logo" ? "Logo" : "Foto de fondo"
                                }
                                userId={user.id}
                                value={field.value}
                                savedValue={saved?.[kind] ?? ""}
                                onChange={field.onChange}
                              />
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {["Logo", "Foto de fondo"].map((label) => (
                        <div
                          key={label}
                          className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-4 text-center text-sm"
                        >
                          <ImageIcon className="size-5" aria-hidden />
                          {label}
                        </div>
                      ))}
                    </div>
                  )}
                </EditorSubsection>
              </EditorSection>

              <EditorSection
                value="comprobante"
                title="Comprobante por WhatsApp"
                optional
              >
                <FormField
                  control={form.control}
                  name="whatsapp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tu WhatsApp</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="10 dígitos"
                          inputMode="tel"
                          autoComplete="tel-national"
                          {...field}
                          onChange={(e) =>
                            field.onChange(normalizeMxPhone(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormDescription>
                        Tu página tendrá un botón para que quien te pague te
                        mande su comprobante
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </EditorSection>

              <EditorSection
                value="redes"
                title="Redes sociales"
                locked={!user}
                optional={!!user}
              >
                {SOCIALS.map((social) => (
                  <FormField
                    key={social}
                    control={form.control}
                    name={social}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{SOCIAL_INFO[social].label}</FormLabel>
                        <FormControl>
                          <div className="flex items-center rounded-md border border-input focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background">
                            <span className="pl-3 text-muted-foreground">
                              @
                            </span>
                            <Input
                              placeholder="tu-negocio"
                              autoComplete="off"
                              autoCapitalize="none"
                              className="border-0 pl-1 focus-visible:ring-0 focus-visible:ring-offset-0"
                              {...field}
                              // Accept "@handle" or a pasted profile URL.
                              onChange={(e) =>
                                field.onChange(normalizeHandle(e.target.value))
                              }
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
              </EditorSection>

              <EditorSection
                value="enlace"
                title="Enlace personalizado"
                locked={!user}
              >
                <FormField
                  control={form.control}
                  name="slug"
                  render={({ field }) => {
                    const suggestion = suggestSlug(
                      values.titulo || values.nombre || "",
                    );
                    const changingSavedLink =
                      saved !== null && field.value !== saved.slug;
                    return (
                      <FormItem>
                        <FormLabel>Tu enlace</FormLabel>
                        <FormControl>
                          <div className="flex items-center rounded-md border border-input focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background">
                            <span className="shrink-0 pl-3 text-sm text-muted-foreground">
                              {host}/
                            </span>
                            <Input
                              placeholder="tu-negocio"
                              autoComplete="off"
                              autoCapitalize="none"
                              maxLength={30}
                              className="min-w-0 border-0 pl-0.5 focus-visible:ring-0 focus-visible:ring-offset-0"
                              {...field}
                              onChange={(e) =>
                                field.onChange(toSlugInput(e.target.value))
                              }
                            />
                            {/* Only the saved link is live; an edited one
                                may not exist yet or be someone else's. */}
                            {saved && field.value === saved.slug && (
                              <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="shrink-0 rounded-l-none text-muted-foreground"
                              >
                                <a
                                  href={`/${saved.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Abrir en una pestaña nueva"
                                >
                                  <ExternalLink aria-hidden />
                                  <span className="sr-only">
                                    Abrir tu página en una pestaña nueva
                                  </span>
                                </a>
                              </Button>
                            )}
                          </div>
                        </FormControl>
                        {!field.value && suggestion.length >= 3 && (
                          <Button
                            type="button"
                            variant="link"
                            size="sm"
                            className="h-auto px-0"
                            onClick={() =>
                              form.setValue("slug", suggestion, {
                                shouldValidate: true,
                              })
                            }
                          >
                            Usar {host}/{suggestion}
                          </Button>
                        )}
                        {changingSavedLink && (
                          <p className="flex items-start gap-2 text-sm text-muted-foreground">
                            <Info
                              className="mt-0.5 size-4 shrink-0"
                              aria-hidden
                            />
                            {host}/{saved.slug} seguirá llevando a tu página,
                            así que los QR que ya compartiste o imprimiste
                            siguen funcionando. Nadie más podrá usarlo.
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
                <ul className="space-y-1.5 text-sm">
                  {[
                    "Un enlace corto y fácil de recordar",
                    "Cambia tus datos sin reimprimir tu QR",
                  ].map((benefit) => (
                    <li key={benefit} className="flex items-center gap-2">
                      <Check className="size-4 shrink-0" aria-hidden />
                      {benefit}
                    </li>
                  ))}
                </ul>
              </EditorSection>
            </Accordion>
          </form>
        </Form>

        <section
          aria-label="Vista previa"
          className="lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">
            Vista previa
          </h2>
          <div className="rounded-2xl border">
            <PaymentCard
              variant="preview"
              cuenta={cuenta || "000000000000000000"}
              titulo={values.titulo}
              nombre={values.nombre || "Tu nombre"}
              banco={values.banco}
              whatsapp={
                /^\d{10}$/.test(values.whatsapp ?? "")
                  ? values.whatsapp
                  : undefined
              }
              estilo={values.estilo}
              logoUrl={
                user && values.logo ? brandingUrl(values.logo) : undefined
              }
              fondoUrl={
                user && values.fondo ? brandingUrl(values.fondo) : undefined
              }
              socials={
                user
                  ? {
                      instagram: values.instagram,
                      tiktok: values.tiktok,
                      facebook: values.facebook,
                    }
                  : undefined
              }
            />
          </div>
        </section>

        <div className="space-y-3 lg:col-start-1 lg:row-start-2">
          {user && (
            <Button
              type="submit"
              form="payment-form"
              className="w-full"
              size="lg"
              disabled={
                form.formState.isSubmitting ||
                (saved !== null && !hasUnsavedChanges)
              }
            >
              {form.formState.isSubmitting ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  Guardando…
                </>
              ) : saved && !hasUnsavedChanges ? (
                <>
                  <Check />
                  Guardado
                </>
              ) : saved ? (
                "Guardar cambios"
              ) : (
                "Guardar mi página"
              )}
            </Button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              size="lg"
              variant={user ? "outline" : "default"}
              disabled={form.formState.isSubmitting}
              onClick={() => openOutput("qr")}
            >
              <QrCode />
              Código QR
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              disabled={form.formState.isSubmitting}
              onClick={() => openOutput("imagenes")}
            >
              <Images />
              Para sociales
            </Button>
          </div>
          {saveError && (
            <p className="text-center text-sm text-destructive">{saveError}</p>
          )}
          {user && hasUnsavedChanges && (
            <p className="text-center text-sm text-muted-foreground">
              Tienes cambios sin guardar. Se guardan al compartir.
            </p>
          )}
          {user && saved && stats && !stats.disabled && (
            <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Eye className="size-4 shrink-0" aria-hidden />
              {stats.views30d === 0
                ? "Todavía no hay visitas. Comparte tu enlace o tu QR."
                : `${visitas(stats.views7d)} en los últimos 7 días · ${visitas(stats.views30d)} en 30`}
            </p>
          )}
          {user && (
            <div className="flex flex-wrap justify-center gap-2 pt-6">
              {saved && (
                <DeleteButton
                  label="Borrar esta página"
                  title="¿Borrar esta página?"
                  consequences={[
                    "Se borran sus datos, su logo y su foto.",
                    <>
                      {host}/{saved.slug} dejará de funcionar, y también los QR
                      que imprimiste o compartiste. El enlace queda reservado
                      para ti: nadie más podrá usarlo.
                    </>,
                  ]}
                  confirmText={saved.slug}
                  onDelete={() => deletePage(saved.id)}
                  done={{
                    title: "Borramos la página",
                    description: `${host}/${saved.slug} ya no existe.`,
                    action: "Volver a tus páginas",
                    href: "/crear",
                  }}
                />
              )}
              <DeleteButton
                label="Borrar mi cuenta"
                title="¿Borrar tu cuenta?"
                consequences={[
                  pageList.length > 1
                    ? `Se borran tus ${pageList.length} páginas, sus imágenes y tu cuenta.`
                    : "Se borran tu página, sus imágenes y tu cuenta.",
                  "Tus enlaces cortos y sus QR dejarán de funcionar. Nadie más podrá usarlos.",
                  "Los enlaces gratuitos que creaste sin cuenta siguen funcionando: sus datos van en el enlace.",
                ]}
                confirmText="borrar"
                onDelete={deleteAccount}
                onDeleted={() => {
                  setDeleted(true);
                  clearDraft();
                }}
                done={{
                  title: "Borramos tu cuenta",
                  description:
                    "Tus páginas, tus imágenes y tu cuenta ya no existen.",
                  action: "Ir al inicio",
                  href: "/",
                }}
              />
            </div>
          )}
        </div>

        <Dialog
          open={output !== null}
          onOpenChange={(open) => !open && setOutput(null)}
        >
          {/* grid-cols-1 keeps the long link from widening the dialog. */}
          <DialogContent className="max-h-[92dvh] grid-cols-1 overflow-y-auto sm:max-w-md">
            {output?.kind === "qr" && (
              <>
                <DialogHeader>
                  <DialogTitle>Tu código QR</DialogTitle>
                  <DialogDescription>
                    {output.saved
                      ? "Abre tu página. Puedes cambiar tus datos cuando quieras: el QR sigue funcionando."
                      : "Abre tu página de pago. Compártelo, descárgalo, imprímelo, lo que quieras."}
                  </DialogDescription>
                </DialogHeader>
                <QrPanel
                  path={output.pagePath}
                  signPath={output.signPath}
                  titulo={output.titulo}
                  saved={output.saved}
                />
              </>
            )}
            {output?.kind === "imagenes" && (
              <>
                <DialogHeader>
                  <DialogTitle>Imágenes para sociales</DialogTitle>
                  <DialogDescription>
                    Desliza para ver más tamaños.
                  </DialogDescription>
                </DialogHeader>
                <SocialImagesPanel
                  imagePaths={output.imagePaths}
                  pagePath={output.pagePath}
                  titulo={output.titulo}
                  shortLink={
                    output.saved ? `${host}${output.pagePath}` : undefined
                  }
                />
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
}
