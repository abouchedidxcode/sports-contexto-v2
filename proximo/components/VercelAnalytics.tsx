"use client";
import { Analytics } from "@vercel/analytics/next";

/** Paths that must never be counted: the private admin area. */
const isPrivate = (url: string): boolean => {
  try { return new URL(url, "https://playproximo.com").pathname.startsWith("/admin"); } catch { return false; }
};

/** Vercel Web Analytics: cookie-less page views, referrers and UTM sources. Only mounted on Vercel builds. */
export function VercelAnalytics(): React.ReactElement {
  return <Analytics beforeSend={(event) => (isPrivate(event.url) ? null : event)} />;
}
