import { Cormorant_Garamond, JetBrains_Mono } from "next/font/google";

/** Serif for the "elegante" style, exposed as --font-elegante. */
export const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-elegante",
  display: "swap",
});

/** Monospace for the "garage" style's numbers, exposed as --font-garage-mono. */
export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-garage-mono",
  display: "swap",
});
