import { type PaymentLink, paymentPagePath } from "./payment-page";

/** Sizes of the images for social media, in the order they're shown. */
export const SOCIAL_FORMATS = [
  "historia",
  "publicacion",
  "cuadrada",
  "horizontal",
] as const;

export type SocialFormat = (typeof SOCIAL_FORMATS)[number];

export const SOCIAL_FORMAT_INFO: Record<
  SocialFormat,
  { name: string; ratio: string; uses: string; width: number; height: number }
> = {
  historia: {
    name: "Historia",
    ratio: "9:16",
    uses: "Historias de Instagram, WhatsApp y Facebook",
    width: 1080,
    height: 1920,
  },
  publicacion: {
    name: "Publicación",
    ratio: "4:5",
    uses: "Publicaciones de Instagram y Facebook",
    width: 1080,
    height: 1350,
  },
  cuadrada: {
    name: "Cuadrada",
    ratio: "1:1",
    uses: "Publicaciones en cualquier red",
    width: 1080,
    height: 1080,
  },
  horizontal: {
    name: "Horizontal",
    ratio: "16:9",
    uses: "Publicaciones de X y Facebook",
    width: 1600,
    height: 900,
  },
};

export function isSocialFormat(value: unknown): value is SocialFormat {
  return SOCIAL_FORMATS.includes(value as SocialFormat);
}

/** Image for a saved page. */
export function savedSocialImagePath(
  slug: string,
  formato: SocialFormat,
): string {
  return `/api/imagen?${new URLSearchParams({ slug, formato })}`;
}

/** Image for a free link: the same params as the link, plus `c`. */
export function linkSocialImagePath(
  link: PaymentLink,
  formato: SocialFormat,
): string {
  const query = paymentPagePath(link).split("?")[1];
  return `/api/imagen?c=${link.cuenta}${query ? `&${query}` : ""}&formato=${formato}`;
}

/** File name to save or share an image as, e.g. "clabe-club-historia.jpg". */
export function socialImageFilename(
  formato: SocialFormat,
  type: string,
): string {
  return `clabe-club-${formato}.${type === "image/jpeg" ? "jpg" : "png"}`;
}
