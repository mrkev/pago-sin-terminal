"use client";

import {
  Check,
  Download,
  ExternalLink,
  Link2,
  LoaderCircle,
  Printer,
  Share2,
} from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import QRCode from "react-qr-code";

import { Button } from "@/components/ui/button";
import {
  SOCIAL_FORMATS,
  SOCIAL_FORMAT_INFO,
  type SocialFormat,
  socialImageFilename,
} from "@/lib/social-images";
import { trackEvent } from "@/lib/track";

import { qrToPng } from "./qr-image";

const QR_FILENAME = "clabe-club-qr.png";

const noopSubscribe = () => () => {};

function useOrigin() {
  return useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => "",
  );
}

function useCanShare() {
  return useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator.share === "function",
    () => false,
  );
}

/**
 * Shares a file through the system share sheet, falling back to a link.
 * Returns whether it was shared (not closed or failed).
 */
async function shareFile(
  file: File,
  title = "Datos de pago",
  url: string,
): Promise<boolean> {
  try {
    const withFile = { title, text: url, files: [file] };
    await navigator.share(
      navigator.canShare?.(withFile) ? withFile : { title, url },
    );
    return true;
  } catch (error) {
    // Closing the share sheet rejects with AbortError; that's fine.
    if (!(error instanceof DOMException && error.name === "AbortError")) {
      console.error(error);
    }
    return false;
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = filename;
  link.href = href;
  link.click();
  URL.revokeObjectURL(href);
}

function CopyLinkButton({
  url,
  from,
}: {
  url: string;
  /** Which dialog it's in, for analytics. */
  from: "qr" | "imagenes";
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      trackEvent("Link copied", { from });
    } catch {
      // Clipboard access can be denied; the link is still visible.
    }
  }

  return (
    <Button variant="outline" onClick={copy}>
      {copied ? <Check /> : <Link2 />}
      {copied ? "Enlace copiado" : "Copiar enlace"}
    </Button>
  );
}

/** The QR code for a page, with ways to share it. */
export function QrPanel({
  path,
  signPath,
  titulo,
  saved,
}: {
  path: string;
  /** The printable sign for this page. */
  signPath: string;
  titulo?: string;
  /** A saved page's short link, not a free link; for analytics. */
  saved: boolean;
}) {
  const origin = useOrigin();
  const canShare = useCanShare();
  const url = `${origin}${path}`;
  const qrRef = useRef<HTMLDivElement>(null);

  async function qrPng() {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) throw new Error("QR not rendered");
    return qrToPng(svg);
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded-lg bg-white p-4" ref={qrRef}>
        <QRCode value={url} size={200} />
      </div>
      <p className="w-full truncate rounded-md bg-muted px-3 py-2 text-center font-mono text-xs">
        {url}
      </p>
      <div className="grid w-full gap-2 sm:grid-cols-2">
        {canShare && (
          <Button
            className="sm:col-span-2"
            onClick={async () => {
              const shared = await shareFile(
                new File([await qrPng()], QR_FILENAME, { type: "image/png" }),
                titulo,
                url,
              );
              if (shared) trackEvent("QR shared", { cuenta: saved });
            }}
          >
            <Share2 />
            Compartir
          </Button>
        )}
        <CopyLinkButton url={url} from="qr" />
        <Button
          variant="outline"
          onClick={async () => {
            downloadBlob(await qrPng(), QR_FILENAME);
            trackEvent("QR downloaded", { cuenta: saved });
          }}
        >
          <Download />
          Descargar QR
        </Button>
        <Button variant="outline" asChild className="sm:col-span-2">
          <a href={signPath} target="_blank" rel="noopener noreferrer">
            <Printer />
            Imprimir letrero
          </a>
        </Button>
        <Button variant="ghost" asChild className="sm:col-span-2">
          <a href={path} target="_blank" rel="noopener noreferrer">
            <ExternalLink />
            Ver página
          </a>
        </Button>
      </div>
    </div>
  );
}

type LoadedImage = { blob: Blob; url: string } | "failed";

/**
 * Fetches each format's image once, so what's shown is also what's
 * shared or downloaded.
 */
function useSocialImages(paths: Record<SocialFormat, string>) {
  const [images, setImages] = useState<
    Partial<Record<SocialFormat, LoadedImage>>
  >({});

  useEffect(() => {
    const controller = new AbortController();
    const urls: string[] = [];
    for (const format of SOCIAL_FORMATS) {
      fetch(paths[format], { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(`Image ${format}: ${response.status}`);
          }
          const blob = await response.blob();
          const url = URL.createObjectURL(blob);
          urls.push(url);
          setImages((prev) => ({ ...prev, [format]: { blob, url } }));
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          console.error(error);
          setImages((prev) => ({ ...prev, [format]: "failed" }));
        });
    }
    return () => {
      controller.abort();
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [paths]);

  return images;
}

// Every slide is this tall, so the dialog doesn't change size as you swipe.
const SLIDE_HEIGHT = "min(55vh, 32rem)";

/**
 * A page's images for social media, one per size, side by side: swipe or
 * pick a size, then share or download the one showing.
 */
export function SocialImagesPanel({
  imagePaths,
  pagePath,
  titulo,
  shortLink,
}: {
  imagePaths: Record<SocialFormat, string>;
  pagePath: string;
  titulo?: string;
  /** For saved pages: the short link, for an Instagram link sticker. */
  shortLink?: string;
}) {
  const origin = useOrigin();
  const canShare = useCanShare();
  const images = useSocialImages(imagePaths);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const format = SOCIAL_FORMATS[active];
  const info = SOCIAL_FORMAT_INFO[format];
  const image = images[format];
  const loaded = image && image !== "failed" ? image : null;

  function onScroll() {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const index = Math.round(scroller.scrollLeft / scroller.clientWidth);
    setActive(Math.min(Math.max(index, 0), SOCIAL_FORMATS.length - 1));
  }

  function show(index: number) {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    scroller.scrollTo({
      left: index * scroller.clientWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  function file() {
    if (!loaded) throw new Error("Image not loaded");
    return new File(
      [loaded.blob],
      socialImageFilename(format, loaded.blob.type),
      {
        type: loaded.blob.type,
      },
    );
  }

  return (
    <div className="flex min-w-0 flex-col items-center gap-4">
      <div
        ref={scrollerRef}
        onScroll={onScroll}
        tabIndex={0}
        aria-label="Tamaños de imagen"
        className="flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-lg [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-scrollbar]:hidden"
      >
        {SOCIAL_FORMATS.map((f, i) => {
          const { name, ratio, width, height } = SOCIAL_FORMAT_INFO[f];
          const slide = images[f];
          return (
            <div
              key={f}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${SOCIAL_FORMATS.length}: ${name}`}
              className="flex w-full shrink-0 snap-center items-center justify-center"
              style={{ height: SLIDE_HEIGHT }}
            >
              <div
                className="relative overflow-hidden rounded-lg border bg-muted"
                style={{
                  aspectRatio: `${width} / ${height}`,
                  width: `min(100%, calc(${SLIDE_HEIGHT} * ${width / height}))`,
                }}
              >
                {slide && slide !== "failed" ? (
                  // eslint-disable-next-line @next/next/no-img-element -- generated image
                  <img
                    src={slide.url}
                    alt={`Imagen ${name.toLowerCase()} (${ratio}) con los datos de pago${titulo ? ` de ${titulo}` : ""}`}
                    className="h-full w-full object-cover"
                  />
                ) : slide === "failed" ? (
                  <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-destructive">
                    No pudimos generar esta imagen. Intenta de nuevo en un
                    momento.
                  </p>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
                    <span className="sr-only">Generando imagen…</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex flex-wrap justify-center gap-1">
          {SOCIAL_FORMATS.map((f, i) => (
            <Button
              key={f}
              type="button"
              size="sm"
              variant={i === active ? "secondary" : "ghost"}
              aria-pressed={i === active}
              className="h-7 px-2.5 text-xs"
              onClick={() => show(i)}
            >
              {SOCIAL_FORMAT_INFO[f].name}
            </Button>
          ))}
        </div>
        <p className="text-center text-sm text-muted-foreground">
          {info.ratio} · {info.uses}
        </p>
      </div>

      {format === "historia" && shortLink && (
        <p className="max-w-sm text-center text-sm text-muted-foreground">
          En Instagram, agrega un sticker de enlace con {shortLink} para que
          puedan tocarlo.
        </p>
      )}

      <div className="grid w-full gap-2 sm:grid-cols-2">
        {canShare && (
          <Button
            className="sm:col-span-2"
            disabled={!loaded}
            onClick={async () => {
              const shared = await shareFile(
                file(),
                titulo,
                `${origin}${pagePath}`,
              );
              if (shared) trackEvent("Image shared", { formato: format });
            }}
          >
            <Share2 />
            Compartir
          </Button>
        )}
        <Button
          variant="outline"
          className={canShare ? "" : "sm:col-span-2"}
          disabled={!loaded}
          onClick={() => {
            const f = file();
            downloadBlob(f, f.name);
            trackEvent("Image downloaded", { formato: format });
          }}
        >
          <Download />
          Descargar imagen
        </Button>
        {canShare && (
          <CopyLinkButton url={`${origin}${pagePath}`} from="imagenes" />
        )}
      </div>
    </div>
  );
}
