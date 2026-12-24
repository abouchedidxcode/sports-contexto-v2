import type { Metadata, Viewport } from "next";
import "@fontsource/press-start-2p/400.css";
import "@fontsource/vt323/400.css";
import "@fontsource/chakra-petch/500.css";
import "@fontsource/chakra-petch/700.css";
import "@fontsource/chakra-petch/700-italic.css";
import "./globals.css";
import "./arcade.css";
import "./arcade-flow.css";
import "./arcade-feedback.css";
import "./arcade-hints.css";
import "./arcade-clock.css";
import "./arcade-card.css";
import "./arcade-ux.css";
import "./arcade-keyboard.css";
import "./arcade-calm.css";
import "./arcade-shell.css";
import "./arcade-howto.css";
import "./arcade-consent.css";
import "./arcade-pages.css";
import "./tv-games.css";
import "./v3-skin.css";
import "./v3-play.css";
import "./v3-clock.css";
import "./v3-screens.css";
import "./v3-mobile.css";
import "./v3-dialogs.css";
import "./visual-hints.css";
import { KEYBOARD_BOOT_SCRIPT } from "@/lib/client/keyboardFlag";
import { JsonLd } from "@/components/seo/JsonLd";
import { VercelAnalytics } from "@/components/VercelAnalytics";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { AnalyticsNotice } from "@/components/AnalyticsNotice";
import { BANNER, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, absoluteUrl, pageOpenGraph, siteUrl } from "@/lib/seo/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: pageOpenGraph("/", SITE_TITLE, SITE_DESCRIPTION),
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION, images: [BANNER.path] },
};
const webApp = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: siteUrl(),
  description: SITE_DESCRIPTION,
  applicationCategory: "Game",
  genre: "Puzzle",
  operatingSystem: "Any",
  browserRequirements: "Requires JavaScript",
  inLanguage: "en",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  image: absoluteUrl(BANNER.path),
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a1646", interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: KEYBOARD_BOOT_SCRIPT }} />
        <noscript><p style={{ padding: 24, maxWidth: 520, margin: "0 auto" }}>Proximo Hoops needs JavaScript to run. Please enable it and reload.</p></noscript>
        <JsonLd data={webApp} />
        {children}
        {process.env["VERCEL"] ? <VercelAnalytics /> : null}
        {process.env["VERCEL"] ? <GoogleAnalytics /> : null}
        {process.env["VERCEL"] ? <AnalyticsNotice /> : null}
      </body>
    </html>
  );
}
