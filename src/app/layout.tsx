import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { HideOnAdmin } from "@/components/HideOnAdmin";
import { indexingEnabled, siteUrl } from "@/lib/seo";
import { site } from "@/content/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${site.name} | International church in Budapest`,
    template: `%s | ${site.name}`,
  },
  description: site.tagline,
  applicationName: site.name,
  robots: indexingEnabled ? { index: true, follow: true } : { index: false, follow: false },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#16294a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className="h-full">
      <head>
        <link
          rel="preload"
          href="/fonts/cormorant-garamond-latin-wght-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link rel="preload" href="/fonts/figtree-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      {/* suppressHydrationWarning: browser extensions such as Grammarly add attributes to <body> before React loads */}
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        {/* The header and footer read the current path; Suspense lets pages with runtime-only paths stream them in. */}
        <Suspense fallback={null}>
          <SiteHeader />
        </Suspense>
        <main id="main" className="flex-1">
          {children}
        </main>
        <Suspense fallback={null}>
          <HideOnAdmin>
            <SiteFooter />
          </HideOnAdmin>
        </Suspense>
      </body>
    </html>
  );
}
