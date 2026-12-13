"use client";

import Link from "next/link";

import { type AnalyticsEvents, trackEvent } from "@/lib/track";

/** A link on the landing page that counts its clicks. */
export function TrackedLink({
  cta,
  lugar,
  onClick,
  ...props
}: React.ComponentProps<typeof Link> & AnalyticsEvents["Landing CTA"]) {
  return (
    <Link
      {...props}
      onClick={(event) => {
        trackEvent("Landing CTA", { cta, lugar });
        onClick?.(event);
      }}
    />
  );
}
