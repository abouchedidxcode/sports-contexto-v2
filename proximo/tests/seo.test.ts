import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { REDIRECTS } from "@/lib/seo/redirects";
import { SITE_DESCRIPTION, SITE_TITLE, absoluteUrl, siteUrl } from "@/lib/seo/site";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { metadata } from "@/app/layout";
import { metadata as howTo } from "@/app/how-to-play/page";
import { metadata as legal } from "@/app/legal/page";
import { metadata as gamesLike } from "@/app/games-like-poeltl/page";
import { metadata as playerIndex } from "@/app/hoops/players/page";
import { PLAYER_PAGES, playerPath } from "@/lib/seo/playerPages";
import { FAQ } from "@/lib/seo/faq";

interface Matcher { pathToRegexp(source: string, keys: unknown[], options: { strict: boolean; sensitive: boolean }): RegExp }
const { pathToRegexp } = createRequire(import.meta.url)("next/dist/compiled/path-to-regexp") as Matcher;

/** Resolves a concrete old URL with the matcher Next itself uses: first match wins. */
function resolve(pathname: string): { destination: string; statusCode: number } | null {
  const rule = REDIRECTS.find((item) => pathToRegexp(item.source, [], { strict: true, sensitive: false }).test(pathname));
  return rule ? { destination: rule.destination, statusCode: rule.statusCode } : null;
}

describe("redirects", () => {
  const cases: [string, string][] = [
    ["/hoops", "/"],
    ["/hoops/players/lebron-james", "/"],
    ["/hoops/players/rodney-stuckey-jr", "/"],
    ["/hoops/players/jermaine-o'neal", "/hoops/players/jermaine-o-neal"],
    ["/hoops/players/primo%C5%BE-brezec", "/hoops/players/primoz-brezec"],
    ["/hoops/legal/data-sources", "/legal"],
    ["/hoops/legal", "/legal"],
    ["/hoops/anything/else", "/"],
    ["/players/x", "/"],
    ["/legal/data-sources", "/legal"],
  ];
  it.each(cases)("%s -> %s with a 301", (from, to) => {
    expect(resolve(from)).toEqual({ destination: to, statusCode: 301 });
  });
  it("never redirects the live pages", () => {
    for (const live of ["/", "/legal", "/how-to-play", "/api/today", "/games-like-poeltl", "/hoops/players", ...PLAYER_PAGES.map((page) => playerPath(page.slug))]) expect(resolve(live)).toBeNull();
  });
  it("only has 301 rules", () => {
    expect(REDIRECTS.every((rule) => rule.statusCode === 301)).toBe(true);
  });
});

describe("sitemap and robots", () => {
  it("lists every public page on the site origin", () => {
    const entries = sitemap();
    expect(entries.map((e) => e.url)).toEqual(["/", "/how-to-play", "/games-like-poeltl", "/hoops/players", ...PLAYER_PAGES.map((page) => playerPath(page.slug)), "/legal"].map(absoluteUrl));
    expect(entries[0]?.changeFrequency).toBe("daily");
    expect(entries.slice(1).every((e) => e.changeFrequency === "monthly" && e.lastModified === undefined)).toBe(true);
  });
  it("defaults to the indexed host and trims trailing slashes", () => {
    expect(siteUrl()).toMatch(/^https?:\/\/[^/]+$/);
  });
  it("points robots at the sitemap and blocks the API", () => {
    const result = robots();
    expect(result.sitemap).toBe(absoluteUrl("/sitemap.xml"));
    expect(JSON.stringify(result.rules)).toContain("/api/");
  });
});

describe("metadata", () => {
  it("has a title and description of sensible length", () => {
    expect(SITE_TITLE.length).toBeGreaterThanOrEqual(50);
    expect(SITE_TITLE.length).toBeLessThanOrEqual(60);
    expect(SITE_DESCRIPTION.length).toBeGreaterThanOrEqual(140);
    expect(SITE_DESCRIPTION.length).toBeLessThanOrEqual(160);
  });
  it("sets canonicals, social cards and indexing", () => {
    expect(metadata.alternates?.canonical).toBe("/");
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(JSON.parse(JSON.stringify(metadata.openGraph))).toMatchObject({ type: "website", url: "/" });
    expect(JSON.parse(JSON.stringify(metadata.twitter))).toMatchObject({ card: "summary_large_image" });
    expect(howTo.alternates?.canonical).toBe("/how-to-play");
    expect(legal.alternates?.canonical).toBe("/legal");
  });
  it("keeps page descriptions within snippet length", () => {
    for (const page of [howTo, legal, gamesLike, playerIndex]) {
      expect(String(page.description).length).toBeGreaterThanOrEqual(110);
      expect(String(page.description).length).toBeLessThanOrEqual(160);
    }
  });
  it("avoids banned UI words in the FAQ", () => {
    expect(JSON.stringify(FAQ)).not.toMatch(/\b(wrong|invalid|failed|incorrect|game over)\b/i);
  });
});
