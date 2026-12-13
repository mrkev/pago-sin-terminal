import { type PaymentLink, paymentPagePath } from "./payment-page";

/** The printable sign: a big QR with the account details under it. */
export const LETRERO_PATH = "/crear/letrero";

/** A saved page's sign; its QR goes to the short link. */
export function savedSignPath(slug: string): string {
  return `${LETRERO_PATH}?${new URLSearchParams({ slug })}`;
}

/** A free link's sign: the same params as the link, plus `c`. */
export function linkSignPath(link: PaymentLink): string {
  const query = paymentPagePath(link).split("?")[1];
  return `${LETRERO_PATH}?c=${link.cuenta}${query ? `&${query}` : ""}`;
}
