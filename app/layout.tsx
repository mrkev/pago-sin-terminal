import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@/components/analytics";

import { ThemeProvider } from "@/components/theme-provider";
import { SITE_URL } from "@/lib/site-url";
import "./globals.css";

/** The site's font; generated images use it too (app/api/imagen/fonts.ts). */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const DESCRIPTION =
  "Tu CLABE en un QR y un enlace, con el look de tu negocio. Quien te paga copia tus datos con un toque.";

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: {
    default: "CLABE.club",
    template: "%s · CLABE.club",
  },
  description: DESCRIPTION,
  // Payment pages set their own; this is for the home page.
  openGraph: {
    type: "website",
    siteName: "CLABE.club",
    locale: "es_MX",
    title: "CLABE.club",
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // next-themes sets the theme class on <html> before hydration.
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
