import path from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

interface Check { name: string; status: "PASS" | "WARN" | "FAIL"; detail: string }
interface Hop { url: string; status: number; location: string | null }
interface Page { titles: string[]; jsonLd: string[]; text: string; canonicals: string[]; og: Record<string, string>; h1Count: number; lang: string | null }
interface ChecksModule {
  parseHtml(html: string): Page;
  checkPage(page: Page, ctx: { url: string; headers: Headers; htmlBytes: number }): Check[];
  checkCanonical(canonicals: string[], pageUrl: string): Check;
  checkJsonLd(label: string, scripts: string[], text: string): Check[];
  checkRobotsTxt(text: string, baseUrl: string): Check[];
  checkSitemapXml(xml: string, baseUrl: string): { results: Check[]; urls: string[] };
  checkRedirectChain(label: string, hops: Hop[], baseHost: string): Check;
  checkHostConsistency(variants: { host: string; status: number; location: string | null }[], hosts: { source: string; host: string }[], serving: string): Check[];
  checkOgImage(label: string, url: string, absolute: boolean, status: number, type: string | null, bytes: number): Check[];
  checkReachability(path: string, status: number, type: string | null, html: boolean, redirected: boolean): Check;
  hostVariants(host: string): { apex: string; www: string } | null;
  ogImageUrl(page: Page, url: string): { url: string; absolute: boolean } | null;
  exitCodeFor(results: Check[]): number;
}
interface AuditModule { parseArgs(argv: string[]): { baseUrl: string | null; json: boolean; oldUrls: string[] } }

let seo: ChecksModule;
let audit: AuditModule;
beforeAll(async () => {
  seo = (await import(pathToFileURL(path.resolve(__dirname, "../scripts/lib/seo-checks.mjs")).href)) as ChecksModule;
  audit = (await import(pathToFileURL(path.resolve(__dirname, "../scripts/seo-audit.mjs")).href)) as AuditModule;
});

const BASE = "https://playproximo.com";
const DESC = "A calm daily basketball puzzle: guess the hidden player by naming others and watch each guess get warmer or colder.";
const QUESTION = "How does Proximo Hoops work?";
const ld = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: QUESTION, acceptedAnswer: { "@type": "Answer", text: "Guess." } }] });
const html = (over: { head?: string; body?: string } = {}): string => `<!doctype html><html lang="en"><head>
<title>How to play Proximo Hoops | Daily Puzzle</title>
<meta name="description" content="${DESC}"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="canonical" href="${BASE}/how-to-play"><meta property="og:title" content="t"><meta property="og:description" content="d">
<meta property="og:image" content="${BASE}/og.png"><meta property="og:url" content="${BASE}/how-to-play"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${ld}</script>${over.head ?? ""}</head><body>${over.body ?? `<h1>How to play</h1><h2>${QUESTION}</h2>`}</body></html>`;
const ctx = { url: `${BASE}/how-to-play`, headers: new Headers(), htmlBytes: 5000 };
const statuses = (checks: Check[]): string[] => checks.map((item) => item.status);
const failing = (checks: Check[]): string[] => checks.filter((item) => item.status !== "PASS").map((item) => item.name);

describe("page checks", () => {
  it("passes a well-formed page", () => {
    expect(failing(seo.checkPage(seo.parseHtml(html()), ctx))).toEqual([]);
  });
  it("fails duplicate titles, missing or doubled h1, missing og and twitter tags", () => {
    const page = seo.parseHtml(html({ head: "<title>Another title that is long enough</title>", body: "<h1>a</h1><h1>b</h1>" }).replace(/<meta property="og:image"[^>]*>/, "").replace(/<meta name="twitter:card"[^>]*>/, ""));
    const bad = seo.checkPage(page, ctx).filter((item) => item.status === "FAIL").map((item) => item.name);
    expect(bad).toEqual(expect.arrayContaining(["/how-to-play: title", "/how-to-play: h1", "/how-to-play: open graph", "/how-to-play: twitter:card"]));
  });
  it("only warns for length, lang and viewport", () => {
    const short = html().replace(/<title>.*<\/title>/, "<title>Short</title>").replace(/content="A calm[^"]*"/, 'content="tiny"').replace(' lang="en"', "").replace(/<meta name="viewport"[^>]*>/, "");
    const results = seo.checkPage(seo.parseHtml(short), ctx);
    expect(statuses(results)).not.toContain("FAIL");
    expect(results.filter((item) => item.status === "WARN")).toHaveLength(4);
  });
  it("fails noindex in meta or header and warns on heavy HTML", () => {
    const meta = seo.checkPage(seo.parseHtml(html({ head: '<meta name="robots" content="noindex, follow">' })), ctx);
    expect(meta.find((item) => item.name.endsWith("indexable"))?.status).toBe("FAIL");
    const header = seo.checkPage(seo.parseHtml(html()), { ...ctx, headers: new Headers({ "x-robots-tag": "noindex" }), htmlBytes: 300_000 });
    expect(header.find((item) => item.name.endsWith("indexable"))?.status).toBe("FAIL");
    expect(header.find((item) => item.name.endsWith("html size"))?.status).toBe("WARN");
  });
  it("ignores h1 text inside inline scripts", () => {
    expect(seo.parseHtml(html({ body: '<h1>One</h1><script>self.__next_f.push("<h1>x</h1>")</script>' })).h1Count).toBe(1);
  });
});

describe("canonical", () => {
  it("accepts self, tolerating a trailing slash", () => {
    expect(seo.checkCanonical([`${BASE}/legal/`], `${BASE}/legal`).status).toBe("PASS");
  });
  it("fails relative, other-page, other-host and repeated canonicals", () => {
    expect(seo.checkCanonical(["/legal"], `${BASE}/legal`).status).toBe("FAIL");
    expect(seo.checkCanonical([`${BASE}/`], `${BASE}/legal`).status).toBe("FAIL");
    expect(seo.checkCanonical(["https://www.playproximo.com/legal"], `${BASE}/legal`).status).toBe("FAIL");
    expect(seo.checkCanonical([], `${BASE}/legal`).status).toBe("FAIL");
    expect(seo.checkCanonical([`${BASE}/legal`, `${BASE}/legal`], `${BASE}/legal`).status).toBe("FAIL");
  });
});

describe("JSON-LD", () => {
  it("passes FAQPage whose questions are visible", () => {
    const page = seo.parseHtml(html());
    expect(statuses(seo.checkJsonLd("/", page.jsonLd, page.text))).toEqual(["PASS", "PASS"]);
  });
  it("fails FAQ questions absent from the page text", () => {
    const results = seo.checkJsonLd("/", [ld], "nothing relevant");
    expect(results.at(-1)?.status).toBe("FAIL");
  });
  it("fails invalid JSON, wrong context and missing type; warns when absent", () => {
    expect(seo.checkJsonLd("/", ["{nope"], "").at(0)?.status).toBe("FAIL");
    expect(seo.checkJsonLd("/", ['{"@context":"https://example.com","@type":"Thing"}'], "").at(0)?.status).toBe("FAIL");
    expect(seo.checkJsonLd("/", ['{"@context":"https://schema.org"}'], "").at(0)?.status).toBe("FAIL");
    expect(seo.checkJsonLd("/", [], "").at(0)?.status).toBe("WARN");
  });
  it("supports @graph", () => {
    const graph = JSON.stringify({ "@context": "https://schema.org", "@graph": [{ "@type": "WebSite" }, { "@type": "Organization" }] });
    expect(seo.checkJsonLd("/", [graph], "").at(0)?.status).toBe("PASS");
  });
});

describe("robots.txt", () => {
  const good = "User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://playproximo.com/sitemap.xml\n";
  it("passes a good file", () => expect(failing(seo.checkRobotsTxt(good, BASE))).toEqual([]));
  it("fails a blanket disallow, missing /api/ rule and missing or foreign sitemap", () => {
    expect(seo.checkRobotsTxt("User-agent: *\nDisallow: /\n", BASE).filter((item) => item.status === "FAIL")).toHaveLength(3);
    expect(seo.checkRobotsTxt(good.replace("playproximo.com", "example.com"), BASE).some((item) => item.status === "FAIL")).toBe(true);
  });
  it("only counts the wildcard group", () => {
    const text = "User-agent: BadBot\nDisallow: /\n\nUser-agent: *\nDisallow: /api/\nSitemap: https://playproximo.com/sitemap.xml";
    expect(failing(seo.checkRobotsTxt(text, BASE))).toEqual([]);
  });
});

describe("sitemap.xml", () => {
  const xml = (locs: string[]): string => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs.map((loc) => `<url><loc>${loc}</loc></url>`).join("")}</urlset>`;
  it("parses locs and decodes entities", () => {
    const parsed = seo.checkSitemapXml(xml([`${BASE}/`, `${BASE}/a?x=1&amp;y=2`]), BASE);
    expect(parsed.urls).toEqual([`${BASE}/`, `${BASE}/a?x=1&y=2`]);
    expect(failing(parsed.results)).toEqual([]);
  });
  it("fails empty, non-urlset, and wrong-host sitemaps", () => {
    expect(seo.checkSitemapXml(xml([]), BASE).results.at(0)?.status).toBe("FAIL");
    expect(seo.checkSitemapXml("<html></html>", BASE).results.at(0)?.status).toBe("FAIL");
    expect(seo.checkSitemapXml(xml(["https://www.playproximo.com/", "/relative"]), BASE).results.some((item) => item.status === "FAIL")).toBe(true);
  });
});

describe("redirect chains", () => {
  const hop = (pathName: string, status: number, to: string | null = null): Hop => ({ url: `${BASE}${pathName}`, status, location: to ? `${BASE}${to}` : null });
  it("passes a single 301 to a 200", () => {
    expect(seo.checkRedirectChain("/hoops", [hop("/hoops", 301, "/"), hop("/", 200)], "playproximo.com").status).toBe("PASS");
    expect(seo.checkRedirectChain("/hoops", [hop("/hoops", 308, "/"), hop("/", 200)], "playproximo.com").status).toBe("PASS");
  });
  it("warns on two hops and non-permanent follow-ups", () => {
    expect(seo.checkRedirectChain("/a", [hop("/a", 301, "/b"), hop("/b", 301, "/"), hop("/", 200)], "playproximo.com").status).toBe("WARN");
  });
  it("fails 302, 404, 500, no redirect, loops, other hosts and runaway chains", () => {
    const check = (hops: Hop[]): string => seo.checkRedirectChain("/x", hops, "playproximo.com").status;
    expect(check([hop("/x", 302, "/"), hop("/", 200)])).toBe("FAIL");
    expect(check([hop("/x", 404)])).toBe("FAIL");
    expect(check([hop("/x", 500)])).toBe("FAIL");
    expect(check([hop("/x", 200)])).toBe("FAIL");
    expect(check([hop("/x", 301, "/y"), hop("/y", 301, "/x"), hop("/x", 301, "/y")])).toBe("FAIL");
    expect(check([hop("/x", 301, "/"), { url: "https://other.com/", status: 200, location: null }])).toBe("FAIL");
    expect(check([hop("/x", 301, "/a"), hop("/a", 301, "/b"), hop("/b", 301, "/c"), hop("/c", 301, "/d")])).toBe("FAIL");
    expect(check([hop("/x", 301, "/"), hop("/", 404)])).toBe("FAIL");
  });
});

describe("host consistency", () => {
  const apex = { host: "playproximo.com", status: 308, location: "https://www.playproximo.com/" };
  const www = { host: "www.playproximo.com", status: 200, location: null };
  it("passes when the canonical host is the serving host and the other redirects", () => {
    const results = seo.checkHostConsistency([apex, www].map((item) => ({ ...item })), [{ source: "canonical", host: "www.playproximo.com" }], "www.playproximo.com");
    expect(results.some((item) => item.status === "FAIL")).toBe(false);
    expect(results.find((item) => item.name === "host consistency")?.status).toBe("PASS");
  });
  it("fails when canonical points at a host that redirects away", () => {
    const results = seo.checkHostConsistency([apex, www], [{ source: "canonical of /", host: "playproximo.com" }], "www.playproximo.com");
    expect(results.find((item) => item.name === "host consistency")?.status).toBe("FAIL");
  });
  it("warns when both hosts serve 200", () => {
    const results = seo.checkHostConsistency([{ ...apex, status: 200, location: null }, www], [], "www.playproximo.com");
    expect(statuses(results).slice(0, 2)).toEqual(["WARN", "WARN"]);
  });
  it("derives variants only for registrable hosts", () => {
    expect(seo.hostVariants("playproximo.com")).toEqual({ apex: "playproximo.com", www: "www.playproximo.com" });
    expect(seo.hostVariants("www.playproximo.com")?.apex).toBe("playproximo.com");
    expect(seo.hostVariants("localhost")).toBeNull();
    expect(seo.hostVariants("proximo-abc.vercel.app")).toBeNull();
    expect(seo.hostVariants("127.0.0.1")).toBeNull();
  });
});

describe("images, reachability and CLI", () => {
  it("checks og:image status, type and size", () => {
    expect(failing(seo.checkOgImage("/", "u", true, 200, "image/png", 1000))).toEqual([]);
    expect(seo.checkOgImage("/", "u", true, 404, null, 0).at(0)?.status).toBe("FAIL");
    expect(seo.checkOgImage("/", "u", true, 200, "text/html", 10).at(0)?.status).toBe("FAIL");
    expect(seo.checkOgImage("/", "u", true, 200, "image/png", 2_000_000).some((item) => item.status === "WARN")).toBe(true);
  });
  it("resolves relative og:image URLs against the page", () => {
    const page = seo.parseHtml(html().replace(`${BASE}/og.png`, "/og.png"));
    expect(seo.ogImageUrl(page, `${BASE}/legal`)).toEqual({ url: `${BASE}/og.png`, absolute: false });
  });
  it("checks status and content type", () => {
    expect(seo.checkReachability("/", 200, "text/html; charset=utf-8", true, false).status).toBe("PASS");
    expect(seo.checkReachability("/", 200, "application/json", true, false).status).toBe("FAIL");
    expect(seo.checkReachability("/legal", 404, "text/html", true, false).status).toBe("FAIL");
    expect(seo.checkReachability("/robots.txt", 200, "text/plain", false, false).status).toBe("PASS");
  });
  it("exits 1 only on FAIL", () => {
    expect(seo.exitCodeFor([{ name: "a", status: "WARN", detail: "" }])).toBe(0);
    expect(seo.exitCodeFor([{ name: "a", status: "FAIL", detail: "" }])).toBe(1);
  });
  it("parses arguments", () => {
    expect(audit.parseArgs(["https://playproximo.com/", "--json"])).toMatchObject({ baseUrl: "https://playproximo.com", json: true });
    const custom = audit.parseArgs(["http://localhost:3206", "--sample-old-urls=hoops,/hoops/players/x"]);
    expect(custom.oldUrls).toEqual(["/hoops", "/hoops/players/x"]);
    expect(audit.parseArgs(["http://localhost:3206"]).oldUrls).toHaveLength(6);
  });
});
