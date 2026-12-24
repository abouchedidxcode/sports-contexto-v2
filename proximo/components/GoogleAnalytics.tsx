"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { GA_ID, gaInitScript } from "@/lib/client/ga";

/** Google Analytics 4 for page views and campaign sources. Not loaded in the private admin area. Only mounted on Vercel builds. */
export function GoogleAnalytics(): React.ReactElement | null {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <>
      <Script id="ga-init" strategy="afterInteractive">{gaInitScript(GA_ID)}</Script>
      <Script id="ga-lib" src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
    </>
  );
}
