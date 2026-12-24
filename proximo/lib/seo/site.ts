import type { Metadata } from "next";

export const DEFAULT_SITE_URL = "https://playproximo.com";
export const SITE_NAME = "Proximo Hoops";
export const SITE_TITLE = "Proximo Hoops: Daily NBA Player Guessing Puzzle Game";
export const SITE_DESCRIPTION =
  "Proximo Hoops is a free daily NBA puzzle. Name the mystery player, follow the clues, and solve seven connected players in one chain. New chain every day.";
/** Social card used for Open Graph, Twitter and JSON-LD: the logo, the pitch and the address at 1200x630. */
export const BANNER = { path: "/images/proximo-og.jpg", width: 1200, height: 630, alt: "Proximo Hoops: name the mystery NBA player" } as const;

/** Single source for the public origin, without a trailing slash. */
export function siteUrl(): string {
  const raw = process.env["NEXT_PUBLIC_SITE_URL"]?.trim();
  return (raw && raw.length > 0 ? raw : DEFAULT_SITE_URL).replace(/\/+$/, "");
}

export function absoluteUrl(path: string): string {
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Per-page Open Graph block. Next replaces openGraph wholesale, so each page repeats the shared fields. */
export function pageOpenGraph(path: string, title: string, description: string): NonNullable<Metadata["openGraph"]> {
  return {
    type: "website", url: path, siteName: SITE_NAME, title, description, locale: "en_US",
    images: [{ url: BANNER.path, width: BANNER.width, height: BANNER.height, alt: BANNER.alt }],
  };
}
