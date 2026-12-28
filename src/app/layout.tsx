import { stagingSessionUser } from "@/lib/staging-user";
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import localFont from "next/font/local";
// The documented `@vercel/analytics/next` entry point fails to resolve under
// this project's Turbopack dev server ("Module not found", reproducible even
// with a clean .next cache, though plain Node resolves it fine) - `/react`
// resolves correctly and the actual pageview tracking (including Next.js
// client-side navigations) is handled by Vercel's injected script patching
// the History API globally, not by this wrapper, so nothing is lost.
import { Analytics } from "@vercel/analytics/react";
import { Suspense } from "react";
import { ReturnToStock } from "@/components/stock/ReturnToStock";
import { NavTrail } from "@/components/BackLink";
import { InlineScript } from "@/components/InlineScript";
import { AskLauncher } from "@/components/assistant/AskLauncher";
import { KeyboardShortcuts } from "@/components/KeyboardShortcuts";
import { PhoneTabBar } from "@/components/PhoneTabBar";
import { SectionColour } from "@/components/SectionColour";
import { dailyEnabled } from "@/lib/daily/enabled";
import { AppResume } from "@/components/AppResume";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { AUTH_HINT_SCRIPT } from "@/lib/auth-hint";
import { CONTACT_EMAIL, GA_ID, INSTAGRAM_URL, SITE_DESCRIPTION, SITE_HEADLINE, SITE_NAME, SITE_TAGLINE, SITE_URL, SITE_VERIFICATION, jsonLd, shareMeta } from "@/lib/site";
import "./globals.css";

// Self-hosted, like IBM Plex Sans below: Google now serves Space Grotesk as one variable file for
// every weight, and next/font/google fails on it the same way. Google's v22 Latin subset, which
// covers weights 300-700 (SIL Open Font License).
const spaceGrotesk = localFont({
  src: "./fonts/space-grotesk-latin.woff2",
  variable: "--font-space-grotesk",
  weight: "300 700",
  display: "swap",
});

// Self-hosted: in Nov 2026 Google started serving IBM Plex Sans as a variable font with a width
// axis, and Vercel's build fails on it in next/font/google ("next/font/google queries have exactly
// one entry"). This is that same file, Google's v23 Latin subset, which covers weights 400-700
// (SIL Open Font License).
const ibmPlexSans = localFont({
  src: "./fonts/ibm-plex-sans-latin.woff2",
  variable: "--font-ibm-plex-sans",
  weight: "400 700",
  display: "swap",
});

// The heading face, Source Serif 4. Self-hosted so a build never waits on Google's font server
// (a production build failed on that fetch). Google's v15 Latin subset, one variable file each
// for upright and italic, used at weights 400 to 700 (SIL Open Font License).
const sourceSerif = localFont({
  src: [
    { path: "./fonts/source-serif-4-latin.woff2", weight: "400 700", style: "normal" },
    { path: "./fonts/source-serif-4-latin-italic.woff2", weight: "400 700", style: "italic" },
  ],
  variable: "--font-source-serif",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}: ${SITE_TAGLINE}`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // Added to an iPhone home screen: opens full-screen, named "NextResearch" under the icon.
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  keywords: [
    "thematic research India",
    "thematic investing India",
    "industry stocks India",
    "Indian stock market research",
    "supply chain stocks India",
    "sector analysis India",
    "data centre stocks India",
    "EV supply chain India",
    "semiconductor stocks India",
    "railway stocks",
    "defence shipbuilding stocks",
    "ALMM solar stocks",
    "power transmission stocks India",
    "hospital stocks India",
    "capital market stocks India",
    "NSE BSE company research",
    "stock basket past performance India",
    "rule-based stock screens India",
    "FII DII flows today",
    "technical indicators backtest NSE",
    "trading strategy tester NSE",
    "stock heatmap India",
  ],
  // No canonical here: every segment inherits this object, so a "/" here pointed 404s and pages
  // without their own at the home page. Each indexable page sets its own (the home page in page.tsx).
  ...shareMeta({ title: SITE_NAME, line: SITE_HEADLINE, path: "/", image: null }),
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
  verification: {
    google: SITE_VERIFICATION.google,
    other: SITE_VERIFICATION.bing ? { "msvalidate.01": SITE_VERIFICATION.bing } : undefined,
  },
};

// The browser bar / status bar colour: the white page background (light is the default). ThemeToggle's
// setTheme (and the init script below) switch it to the dark one when dark mode is chosen.
export const viewport: Viewport = {
  themeColor: "#ffffff",
};

const SITE_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#org`,
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      logo: `${SITE_URL}/icons/icon-512.png`,
      slogan: SITE_TAGLINE,
      email: CONTACT_EMAIL,
      sameAs: [INSTAGRAM_URL],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#org` },
      inLanguage: "en-IN",
    },
  ],
};

// Applied synchronously during HTML parsing, before first paint, so a saved
// "dark" choice never flashes the server-rendered light default (see Next's
// "preventing flash before hydration" guide — useEffect runs too late). The
// `<html>` below renders a literal data-theme="light" default; suppressHydrationWarning
// tells React to accept whatever this script leaves in the DOM instead of
// treating the light->dark rewrite as a mismatch. Keep the storage key and
// values in sync with ThemeToggle.tsx.
const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem("nr-theme");if(t==="dark"){document.documentElement.setAttribute("data-theme","dark");var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","#0c1110")}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${sourceSerif.variable} ${spaceGrotesk.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <head>
        {/* Runs once, synchronously, during the server HTML's parse; InlineScript flips its
            type to text/plain on the client so React never renders a live <script>. */}
        <InlineScript html={THEME_INIT_SCRIPT} />
        {/* Pages are cached for everyone, so the header's signed-in parts are filled in the browser;
            this marks <html data-auth="in"> when a session cookie exists, before the first paint,
            so a signed-in visitor never sees "Sign up" flash first. */}
        <InlineScript html={AUTH_HINT_SCRIPT} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(SITE_JSON_LD) }} />
      </head>
      <body className="min-h-full flex flex-col bg-bg text-ink">
        {/* The section's colour, before the page itself so its first paint already has it. */}
        <SectionColour />
        {children}
        {/* Reads ?stock= (useSearchParams), so it needs its own Suspense boundary to keep
            the rest of every page prerenderable. */}
        <Suspense fallback={null}>
          <ReturnToStock />
        </Suspense>
        {/* Notes each page visited, for the back-style buttons (BackLink); reads the URL too. */}
        <Suspense fallback={null}>
          <NavTrail />
        </Suspense>
        {/* ⌥/Alt + letter top-bar shortcuts, on every page. */}
        <KeyboardShortcuts daily={dailyEnabled()} />
        {/* Phones: the bottom tab bar (Home, Analysis, Baskets, Watchlist, Daily); not on the 3D explorer. */}
        <PhoneTabBar daily={dailyEnabled()} staging={stagingSessionUser()} />
        {/* NextResearch Intel: its button (tablet up) and answer panel; reads the URL to know the page it is about. */}
        <Suspense fallback={null}>
          <AskLauncher />
        </Suspense>
        <AppResume />
        <Analytics />
        {GA_ID && <GoogleAnalytics id={GA_ID} />}
      </body>
    </html>
  );
}
