import type { Metadata, Viewport } from "next";
import { Noto_Sans_Georgian } from "next/font/google";
import "./globals.css";
import { AnalyticsScripts } from "@/components/analytics-scripts";
import { CookieConsent } from "@/components/cookie-consent";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";
import { JsonLd } from "@/components/json-ld";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { CompareProvider } from "@/lib/use-compare";
import { FavoritesProvider } from "@/lib/use-favorites";
import { CompareTray } from "@/components/compare-tray";
import { BottomStack } from "@/components/bottom-stack";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { siteUrl } from "@/config/site";
import { THEME_COLORS, THEME_INIT_SCRIPT } from "@/lib/theme";

// Self-hosted by next/font: no render-blocking Google Fonts stylesheet, no
// third-party connection, and a size-adjusted fallback while it loads. 500 is
// kept because font-medium is used throughout. The serif face that used to be
// loaded here was referenced nowhere; the OG image loads its own fonts.
const notoSansGeorgian = Noto_Sans_Georgian({
  subsets: ["georgian", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-georgian",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  // "Fasmetri" is kept in the Latin alphabet in every default title and
  // description: the brand query people actually type is the Latin one, and a
  // page built entirely of Georgian text gives that query nothing to match.
  title: { default: "ფასმეტრი (Fasmetri) — ფასების შედარება ქართულ მაღაზიებში", template: "%s — ფასმეტრი (Fasmetri)" },
  description: "Fasmetri.ge — შეადარე ფასები, იპოვე აქციები და საუკეთესო შეთავაზებები ქართულ ონლაინ მაღაზიებში.",
  openGraph: {
    title: "ფასმეტრი (Fasmetri) — ფასების შედარება ქართულ მაღაზიებში",
    description: "Fasmetri.ge — შეადარე ფასები, იპოვე აქციები და საუკეთესო შეთავაზებები ქართულ ონლაინ მაღაზიებში.",
    siteName: "ფასმეტრი (Fasmetri)",
    locale: "ka_GE",
    type: "website",
    // A plain file in public/, not app/opengraph-image.*: on Cloudflare Workers
    // a file-convention image becomes a route with the PNG inlined into the
    // Worker (~430 KiB gzipped), and the Free plan caps the Worker at 3 MiB.
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "ფასმეტრი — ფასების შედარება ქართულ მაღაზიებში" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ფასმეტრი (Fasmetri) — ფასების შედარება ქართულ მაღაზიებში",
    description: "Fasmetri.ge — შეადარე ფასები, იპოვე აქციები და საუკეთესო შეთავაზებები ქართულ ონლაინ მაღაზიებში.",
    images: ["/og.png"],
  },
  // Same reason as og.png: from public/, so it isn't inlined into the Worker.
  // icon.png / icon.svg / favicon.ico stay file-based (a few KiB).
  icons: { apple: [{ url: "/apple-icon.png", sizes: "1024x1024", type: "image/png" }] },
  // Search-console ownership proof. Held in env so a token can be added without
  // a code change or redeploy of this file; when unset the tag is simply not
  // emitted, which is what we want rather than an empty content="" meta.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION || undefined,
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "ფასმეტრი", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Both schemes are supported (globals.css dark variant). The browser chrome
  // follows the OS here; ThemeToggleButton rewrites these metas when the
  // visitor picks a theme by hand.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
  colorScheme: "light dark",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const base = siteUrl();
  const siteJsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "ფასმეტრი",
      // Both spellings are declared so a Latin brand query resolves to this
      // site rather than to the unrelated "Fasmetrics" company.
      alternateName: ["Fasmetri", "Fasmetri.ge", "ფასმეტრი.ge"],
      url: base,
      inLanguage: "ka-GE",
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${base}/search?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "ფასმეტრი",
      alternateName: ["Fasmetri", "Fasmetri.ge"],
      url: base,
      logo: `${base}/brand/fasmetri-logo.png`,
      description: "Fasmetri (ფასმეტრი) — ქართული ფასების შედარების პლატფორმა.",
      // sameAs is what ties the domain to the brand's own social profiles, so a
      // search for the name has more than one property pointing back here.
      sameAs: [
        "https://www.facebook.com/fasmetri",
        "https://www.instagram.com/fasmetri.ge/",
        "https://www.tiktok.com/@fasmetrigeorgia",
      ],
    },
  ];

  return (
    // suppressHydrationWarning: THEME_INIT_SCRIPT may set data-theme on <html>
    // before React hydrates; that attribute is intentionally not React's.
    <html lang="ka" className={`${notoSansGeorgian.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Applies a stored light/dark choice before first paint (no flash).
            Inline and synchronous on purpose; CSP allows inline scripts. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/*
          Every product image (incl. the LCP hero + first listing cards) is served
          through the wsrv.nl image proxy. Warming the DNS + TLS connection here
          removes that handshake from the LCP image's critical path. crossOrigin is
          required because next/image fetches the optimized image anonymously.
        */}
        <link rel="preconnect" href="https://wsrv.nl" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://wsrv.nl" />
      </head>
      {/* Bottom clearance for the fixed mobile nav lives in globals.css
          (body padding-bottom: var(--mobile-chrome-bottom)) — one source only. */}
      <body className="flex min-h-full flex-col">
        {/* First focusable element: lets keyboard users jump past the header. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent focus:shadow-[var(--shadow-lg)]"
        >
          გადასვლა კონტენტზე
        </a>
        <JsonLd data={siteJsonLd} />
        <CompareProvider>
          <FavoritesProvider>
            <SiteHeader />
            <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
              {children}
            </main>
            <SiteFooter />
            <MobileBottomNav />
            {/* One fixed stack above the bottom nav: the compare tray is pushed
                up while the cookie banner is open instead of hiding under it. */}
            <BottomStack>
              <CompareTray />
              <CookieConsent />
            </BottomStack>
          </FavoritesProvider>
        </CompareProvider>
        <AnalyticsScripts />
        {/*
          Vercel Web Analytics, alongside GA4 rather than instead of it. It is
          served first-party from /_vercel/insights on our own domain, so the
          ad blockers that strip Google Analytics — Brave blocks it by default,
          and gtag/js is simply ERR_ABORTED there — cannot remove it. GA still
          carries the custom funnel events; this carries the honest traffic count.
        */}
        {process.env.NEXT_PUBLIC_DEPLOY_TARGET !== "cloudflare" && <VercelAnalytics />}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
