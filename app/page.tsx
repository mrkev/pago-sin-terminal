import {
  ArrowRight,
  Check,
  ChevronDown,
  Images,
  Link2,
  Palette,
  QrCode,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PaymentCard } from "@/components/payment-card/payment-card";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { HeaderAccount } from "@/components/landing/header-account";
import { TrackedLink } from "@/components/landing/tracked-link";
import { EJEMPLOS, EJEMPLO_PAGE, EJEMPLO_PATH } from "@/lib/ejemplos";
import { ESTILOS, ESTILO_INFO } from "@/lib/estilos";
import { LEGAL_PUBLISHED, PRIVACY_PATH, TERMS_PATH } from "@/lib/legal";
import { SITE_URL } from "@/lib/site-url";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "CLABE.club: tu CLABE en un QR y un enlace" },
  alternates: { canonical: "/" },
};

const EDITOR = "/crear";
const SIGN_IN = "/crear?entrar";
const SIGN_UP = "/crear?entrar=registro";

/** The example page on the production site, e.g. clabe.club/cafe-ejemplar. */
const EXAMPLE_URL = new URL(EJEMPLO_PATH, SITE_URL);
const EXAMPLE_LINK_TEXT = `${EXAMPLE_URL.host}${EXAMPLE_URL.pathname}`;
/** Drawn at build time (app/api/qr/ejemplo). */
const EXAMPLE_QR = "/api/qr/ejemplo";

const STEPS = [
  {
    title: "Escribe tu CLABE",
    text: "O tu tarjeta de débito, y el nombre del beneficiario. Con eso basta.",
  },
  {
    title: "Elige tu estilo",
    text: "Neutral, Elegante o Garage. Con cuenta, también tu logo y una foto de fondo.",
  },
  {
    title: "Comparte tu QR y tu enlace",
    text: "Imprime tu QR, manda tu enlace por WhatsApp o sube tu imagen a tus historias.",
  },
];

const HERO_POINTS = [
  { icon: QrCode, text: "Código QR para imprimir" },
  { icon: Link2, text: "Enlace para chats y redes" },
  { icon: Palette, text: "Con el look de tu negocio" },
];

const FREE_FEATURES = [
  "Página de pago con tus datos",
  "Código QR e imágenes para sociales",
  "Botón para recibir comprobantes por WhatsApp",
  "Tres estilos",
];

const ACCOUNT_FEATURES = [
  "Todo lo de sin cuenta",
  `Enlace corto: ${SITE_URL.host}/tu-negocio`,
  "Hasta 3 páginas, cada una con su enlace",
  "Tu logo y una foto de fondo",
  "Tus redes sociales",
  "Cambia tus datos sin reimprimir tu QR",
];

const FAQ = [
  {
    q: "¿Cómo hago un código QR con mi CLABE?",
    a: "Escribe tu CLABE y tu nombre en el editor, elige un estilo y toca «Código QR». Lo descargas al momento para imprimirlo o compartirlo. No necesitas cuenta.",
  },
  {
    q: "¿Qué es una CLABE?",
    a: "Es el número de 18 dígitos para recibir transferencias de cualquier banco en México. La encuentras en la app de tu banco o en tu estado de cuenta.",
  },
  {
    q: "¿Es seguro compartir mi CLABE?",
    a: "Sí. Con tu CLABE solo pueden depositarte; no sirve para sacar dinero de tu cuenta. Si usas tu tarjeta de débito, solo pedimos el número: nunca la fecha de vencimiento ni el código de seguridad.",
  },
  {
    q: "¿Cobran comisión por cada pago?",
    a: "No. El dinero va de la cuenta de quien te paga directo a la tuya, sin pasar por nosotros.",
  },
  {
    q: "¿Cómo sé que ya me pagaron?",
    a: "Revisa la app de tu banco: las transferencias suelen llegar en segundos. Si agregas tu WhatsApp, tu página tiene un botón para que quien te pague te mande su comprobante.",
  },
  {
    q: "¿Necesito crear una cuenta?",
    a: "No. Sin cuenta, tus datos van dentro del enlace y del código QR. Con cuenta, tienes un enlace corto, tu logo y tus redes, y puedes cambiar tus datos sin reimprimir el QR.",
  },
  {
    q: "¿Puedo usar mi tarjeta de débito?",
    a: "Sí. Si no tienes tu CLABE a la mano, usa los 16 dígitos de tu tarjeta de débito y elige tu banco.",
  },
];

export default function Landing() {
  return (
    <>
      <StructuredData />
      <SiteHeader />
      <main>
        <Hero />
        <Share />
        <Styles />
        <HowItWorks />
        <Plans />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}

/**
 * What the site is and its FAQ, for search engines (schema.org JSON-LD).
 * `<` is escaped so the JSON can't close the script tag.
 */
function StructuredData() {
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "CLABE.club",
      url: SITE_URL.href,
      inLanguage: "es-MX",
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ];
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4">
        <Link href="/" className="text-lg font-bold">
          CLABE.club
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="hidden md:inline-flex"
          >
            <a href="#como-funciona">Cómo funciona</a>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="hidden md:inline-flex"
          >
            <a href="#preguntas">Preguntas</a>
          </Button>
          <HeaderAccount editorHref={EDITOR} signInHref={SIGN_IN} />
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--muted))_0%,transparent_60%)]"
      />
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-24">
        <div>
          <p className="inline-flex rounded-full border bg-background px-3 py-1 text-sm text-muted-foreground">
            Deja de dictar tu CLABE
          </p>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Tu CLABE en un QR y un enlace
          </h1>
          <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
            Crea una página con tus datos y el look de tu negocio. Quien te paga
            escanea tu QR o abre tu enlace y copia tu CLABE con un toque: sin
            papelitos, capturas ni 18 dígitos que teclear.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <TrackedLink href={EDITOR} cta="crear" lugar="hero">
                Crear mi página
                <ArrowRight />
              </TrackedLink>
            </Button>
            <Button asChild size="lg" variant="outline">
              <TrackedLink href={EJEMPLO_PATH} cta="ejemplo" lugar="hero">
                Ver un ejemplo
              </TrackedLink>
            </Button>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {HERO_POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon className="size-4 shrink-0 text-foreground" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>

        <figure className="relative mx-auto w-full max-w-[21rem] pb-6 pl-6 sm:pl-10">
          <Phone>
            <PaymentCard
              variant="preview"
              cuenta={EJEMPLO_PAGE.cuenta}
              titulo={EJEMPLO_PAGE.titulo}
              nombre={EJEMPLO_PAGE.nombre}
              estilo={EJEMPLO_PAGE.estilo}
              logoUrl={EJEMPLO_PAGE.logoUrl}
              fondoUrl={EJEMPLO_PAGE.fondoUrl}
            />
          </Phone>
          <p className="absolute -right-2 bottom-28 flex rotate-3 items-center gap-1.5 rounded-full border bg-background px-3 py-1.5 text-sm font-medium shadow-lg sm:-right-6">
            <Link2 className="size-4 shrink-0" aria-hidden />
            {EXAMPLE_LINK_TEXT}
          </p>
          <div className="absolute bottom-0 left-0 w-32 -rotate-6 rounded-xl border bg-white p-2.5 text-center text-neutral-900 shadow-xl sm:w-36">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG */}
            <img
              src={EXAMPLE_QR}
              alt=""
              width={1}
              height={1}
              className="h-auto w-full"
            />
            <p className="mt-1 text-xs font-semibold">Escanea para pagar</p>
          </div>
          <figcaption className="sr-only">
            Ejemplo de una página de pago, con su código QR y su enlace.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

/** A phone outline around a payment page preview. Not interactive. */
function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative aspect-[9/18.5] overflow-hidden rounded-[2.5rem] border-[10px] border-neutral-900 bg-neutral-900 shadow-2xl dark:border-neutral-700 dark:bg-neutral-700">
      <div
        aria-hidden
        className="absolute top-2 left-1/2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-neutral-900 dark:bg-neutral-700"
      />
      {/* Zoomed out so the card lays out at a phone's width. The padding
          is !important because the card's styles aren't in a layer. */}
      <div
        inert
        className="h-full overflow-hidden [zoom:0.75] [&_.pc]:min-h-full [&_.pc]:pt-12!"
      >
        {children}
      </div>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">
        {eyebrow}
      </p>
      <h2 className="mt-3 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {text && (
        <p className="mt-4 text-lg text-pretty text-muted-foreground">{text}</p>
      )}
    </div>
  );
}

function HowItWorks() {
  return (
    <section id="como-funciona" className="scroll-mt-14 border-y bg-muted/40">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
        <SectionHeading
          eyebrow="Cómo funciona"
          title="Tu página de pago en tres pasos"
        />
        <ol className="mt-12 grid gap-4 md:grid-cols-3 md:gap-6">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="rounded-2xl border bg-background p-6"
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Styles() {
  return (
    <section className="mx-auto max-w-6xl py-16 sm:py-24">
      <div className="px-4">
        <SectionHeading
          eyebrow="Estilos"
          title="Que se vea como tu negocio"
          text="Elige entre tres estilos. Con cuenta, agrega tu logo y una foto de fondo."
        />
      </div>
      {/* Swipeable on small screens, three columns on large ones. */}
      <ul className="mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible">
        {ESTILOS.map((estilo) => (
          <li
            key={estilo}
            className="flex w-[85%] shrink-0 snap-center flex-col sm:w-[60%] md:w-[45%] lg:w-auto"
          >
            <div
              inert
              className="flex-1 overflow-hidden rounded-2xl border shadow-sm [&_.pc]:h-full [&_.pc]:items-center!"
            >
              <PaymentCard variant="preview" {...EJEMPLOS[estilo]} />
            </div>
            <p className="mt-3 text-center text-sm font-medium">
              {ESTILO_INFO[estilo].label}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Share() {
  return (
    <section className="border-y bg-muted/40">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
        <SectionHeading
          eyebrow="Comparte"
          title="Tus datos, donde te paguen"
          text="En el mostrador, por chat o en tus redes."
        />
        <div className="mt-12 grid gap-4 md:grid-cols-3 md:gap-6">
          <ShareCard
            icon={QrCode}
            title="Código QR"
            text="Imprímelo para tu mostrador, tu puesto o tus notas. Al escanearlo, abre tu página de pago."
          >
            <div className="w-40 rounded-xl bg-white p-4 text-center text-neutral-900 shadow-lg">
              <p className="text-[0.6875rem] font-semibold tracking-wide uppercase">
                Paga por transferencia
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG */}
              <img
                src={EXAMPLE_QR}
                alt=""
                width={1}
                height={1}
                className="mt-2 h-auto w-full"
              />
              <p className="mt-1 text-sm font-bold">{EJEMPLO_PAGE.titulo}</p>
            </div>
          </ShareCard>

          <ShareCard
            icon={Images}
            title="Imágenes para sociales"
            text="Tus datos y tu QR en una imagen para historias y publicaciones, en cuatro tamaños."
          >
            <Image
              src="/api/imagen/ejemplo/historia"
              alt=""
              width={1080}
              height={1920}
              className="h-[88%] w-auto rounded-lg shadow-lg"
            />
          </ShareCard>

          <ShareCard
            icon={Link2}
            title="Tu enlace"
            text="Mándalo por chat o ponlo en tu bio. Con tu WhatsApp, quien te paga te manda su comprobante con un toque."
          >
            <div className="flex w-full max-w-60 flex-col gap-2 text-sm">
              <p className="self-end rounded-2xl rounded-br-sm bg-[#d9fdd3] px-3 py-2 text-neutral-900 shadow-sm dark:bg-[#005c4b] dark:text-neutral-50">
                Te paso mis datos:{" "}
                <span className="break-all text-sky-700 underline dark:text-sky-300">
                  {EXAMPLE_LINK_TEXT}
                </span>
              </p>
              <p className="self-start rounded-2xl rounded-bl-sm border bg-background px-3 py-2 shadow-sm">
                ¡Listo! Ahí va mi comprobante
              </p>
            </div>
          </ShareCard>
        </div>
      </div>
    </section>
  );
}

function ShareCard({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <article className="overflow-hidden rounded-2xl border bg-background">
      <div
        aria-hidden
        className="flex aspect-[4/3] items-center justify-center border-b bg-muted/60 p-6"
      >
        {children}
      </div>
      <div className="p-6">
        <h3 className="flex items-center gap-2 text-lg font-semibold">
          <Icon className="size-5" />
          {title}
        </h3>
        <p className="mt-2 text-muted-foreground">{text}</p>
      </div>
    </article>
  );
}

function Plans() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
      <SectionHeading
        eyebrow="Con o sin cuenta"
        title="Empieza ya. Crea una cuenta cuando quieras más."
      />
      <div className="mx-auto mt-12 grid max-w-4xl gap-4 md:grid-cols-2 md:gap-6">
        <Plan
          name="Sin cuenta"
          tagline="Para empezar ahora mismo"
          features={FREE_FEATURES}
          cta={
            <Button asChild variant="outline" size="lg" className="w-full">
              <TrackedLink href={EDITOR} cta="crear" lugar="planes">
                Crear mi página
              </TrackedLink>
            </Button>
          }
        />
        <Plan
          name="Con cuenta"
          tagline="Para tu negocio, con tu marca"
          features={ACCOUNT_FEATURES}
          highlighted
          cta={
            <Button asChild size="lg" className="w-full">
              <TrackedLink href={SIGN_UP} cta="registro" lugar="planes">
                Crear cuenta
              </TrackedLink>
            </Button>
          }
        />
      </div>
    </section>
  );
}

function Plan({
  name,
  tagline,
  features,
  cta,
  highlighted = false,
}: {
  name: string;
  tagline: string;
  features: string[];
  cta: React.ReactNode;
  highlighted?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-2xl border p-6 sm:p-8",
        highlighted && "border-primary ring-1 ring-primary",
      )}
    >
      <h3 className="text-xl font-semibold">{name}</h3>
      <p className="mt-1 text-muted-foreground">{tagline}</p>
      <ul className="mt-6 flex-1 space-y-3">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-3">
            <Check className="mt-0.5 size-5 shrink-0" aria-hidden />
            <span className="min-w-0 break-words">{feature}</span>
          </li>
        ))}
      </ul>
      <div className="mt-8">{cta}</div>
    </div>
  );
}

function Faq() {
  return (
    <section id="preguntas" className="scroll-mt-14 border-t bg-muted/40">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:py-24">
        <SectionHeading eyebrow="Preguntas" title="Preguntas frecuentes" />
        <div className="mt-12 divide-y rounded-2xl border bg-background">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group px-5 py-4 sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="mt-3 text-pretty text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
      <div className="rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12 sm:py-20">
        <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          Deja de dictar tu CLABE
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-primary-foreground/80">
          Crea tu QR y tu enlace, con tu estilo, en un minuto.
        </p>
        <Button asChild size="lg" variant="secondary" className="mt-8">
          <TrackedLink href={EDITOR} cta="crear" lugar="final">
            Crear mi página
            <ArrowRight />
          </TrackedLink>
        </Button>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row">
        <p>
          <span className="font-semibold text-foreground">CLABE.club</span> · Tu
          CLABE en un QR y un enlace
        </p>
        <div className="flex items-center gap-4">
          <TrackedLink
            href={EDITOR}
            cta="crear"
            lugar="footer"
            className="hover:text-foreground"
          >
            Crear mi página
          </TrackedLink>
          <TrackedLink
            href={SIGN_IN}
            cta="entrar"
            lugar="footer"
            className="hover:text-foreground"
          >
            Iniciar sesión
          </TrackedLink>
          {LEGAL_PUBLISHED && (
            <>
              <Link href={PRIVACY_PATH} className="hover:text-foreground">
                Privacidad
              </Link>
              <Link href={TERMS_PATH} className="hover:text-foreground">
                Términos
              </Link>
            </>
          )}
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}
