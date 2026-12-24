import { PLAYER_PAGES, playerPath } from "./playerPages";

export interface Redirect { source: string; destination: string; statusCode: 301 }

/**
 * The previous site lived under /hoops. Keep those URLs' ranking signals by sending them to the matching new page.
 * About 90 player pages are live again at their old addresses, so those are excluded; every other old player URL goes home.
 */
const LIVE_SLUGS = PLAYER_PAGES.map((page) => page.slug).join("|");

/** Old spellings with an accent or apostrophe, matched as typed and percent-encoded. */
const RENAMED: Redirect[] = PLAYER_PAGES.flatMap((page) =>
  page.oldSlugs.flatMap((old) => [...new Set([old, encodeURIComponent(old), encodeURIComponent(old).replace(/'/g, "%27")])]
    .map((spelling): Redirect => ({ source: playerPath(spelling), destination: playerPath(page.slug), statusCode: 301 }))));

export const REDIRECTS: readonly Redirect[] = [
  { source: "/hoops", destination: "/", statusCode: 301 },
  { source: "/hoops/legal/:path*", destination: "/legal", statusCode: 301 },
  ...RENAMED,
  { source: `/hoops/players/:path((?!(?:${LIVE_SLUGS})(?:/|$)).+)`, destination: "/", statusCode: 301 },
  { source: "/hoops/:path((?!players(?:/|$)).*)", destination: "/", statusCode: 301 },
  { source: "/players/:path*", destination: "/", statusCode: 301 },
  { source: "/legal/data-sources", destination: "/legal", statusCode: 301 },
];
