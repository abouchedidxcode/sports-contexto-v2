#!/usr/bin/env node
/**
 * Post-deploy SEO audit for Proximo Hoops.
 *
 *   node scripts/seo-audit.mjs <baseUrl> [--json] [--sample-old-urls=hoops,hoops/players/lebron-james,...]
 *
 * Read-only GET requests against public pages. No secrets are read, sent or printed.
 * Exit code 1 when any check FAILs. The check functions live in scripts/lib/seo-checks.mjs and are unit tested.
 */
import { pathToFileURL } from "node:url";
import {
  MAX_REDIRECT_HOPS, checkHostConsistency, checkJsonLd, checkOgImage, checkPage, checkReachability, checkRedirectChain,
  checkRobotsTxt, checkSitemapXml, exitCodeFor, hostVariants, ogImageUrl, parseHtml, safeUrl,
} from "./lib/seo-checks.mjs";

export const USER_AGENT = "ProximoHoopsSeoAudit/1.0";
export const TIMEOUT_MS = 10_000;
export const SITEMAP_FETCH_CAP = 120;
export const HTML_PAGES = ["/", "/how-to-play", "/games-like-poeltl", "/hoops/players", "/hoops/players/rodney-stuckey", "/legal"];
export const DEFAULT_OLD_URLS = ["/hoops", "/hoops/players/lebron-james", "/hoops/players/stephen-curry", "/hoops/legal/data-sources", "/players/lebron-james", "/legal/data-sources"];

export function parseArgs(argv) {
  const opts = { baseUrl: null, json: false, oldUrls: DEFAULT_OLD_URLS };
  for (const arg of argv) {
    if (arg === "--json") opts.json = true;
    else if (arg.startsWith("--sample-old-urls=")) {
      const list = arg.slice("--sample-old-urls=".length).split(",").map((item) => item.trim()).filter(Boolean);
      if (list.length) opts.oldUrls = list.map((item) => `/${item.replace(/^\/+/, "")}`);
    } else if (!arg.startsWith("--") && !opts.baseUrl) opts.baseUrl = arg.replace(/\/+$/, "");
  }
  return opts;
}

/** One GET without following redirects. Never throws; status 0 means a network error or timeout. */
export async function request(url, { binary = false } = {}) {
  try {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS) });
    const buffer = Buffer.from(await response.arrayBuffer());
    const location = response.headers.get("location");
    return { url, status: response.status, headers: response.headers, location: location ? safeUrl(location, url)?.href ?? location : null, bytes: buffer.length, text: binary ? "" : buffer.toString("utf8") };
  } catch (error) {
    return { url, status: 0, headers: new Headers(), location: null, bytes: 0, text: "", error: error instanceof Error ? error.message : String(error) };
  }
}

/** Follow redirects by hand. Returns every response in order; stops on a loop or after MAX_REDIRECT_HOPS redirects. */
export async function followChain(url) {
  const hops = [];
  let next = url;
  while (next) {
    const hop = await request(next);
    hops.push(hop);
    if (!(hop.status >= 300 && hop.status < 400 && hop.location)) break;
    if (hops.some((seen) => seen.url === hop.location)) {
      hops.push({ ...hop, url: hop.location, status: hop.status });
      break;
    }
    if (hops.length > MAX_REDIRECT_HOPS) break;
    next = hop.location;
  }
  return hops;
}

async function auditPages(base, results, hostSources) {
  let servingHost = null;
  for (const path of HTML_PAGES) {
    const hops = await followChain(base + path);
    const final = hops.at(-1);
    const type = final.headers.get("content-type");
    results.push(checkReachability(path, final.status, type, true, hops.length > 1));
    if (final.status === 0) results.push({ name: `reach ${path}`, status: "FAIL", detail: final.error });
    if (path === "/" && final.status === 200) servingHost = new URL(final.url).host;
    if (final.status !== 200 || !/text\/html/i.test(type ?? "")) continue;
    const page = parseHtml(final.text);
    results.push(...checkPage(page, { url: final.url, headers: final.headers, htmlBytes: final.bytes }));
    results.push(...checkJsonLd(path, page.jsonLd, page.text));
    const canonicalHost = safeUrl(page.canonicals[0] ?? "")?.host;
    const ogHost = safeUrl(page.og["og:url"] ?? "")?.host;
    if (canonicalHost) hostSources.push({ source: `canonical of ${path}`, host: canonicalHost });
    if (ogHost) hostSources.push({ source: `og:url of ${path}`, host: ogHost });
    const image = ogImageUrl(page, final.url);
    if (image) {
      const file = await request(image.url, { binary: true });
      results.push(...checkOgImage(path, image.url, image.absolute, file.status, file.headers.get("content-type"), file.bytes));
    }
  }
  return servingHost;
}

async function auditRobotsAndSitemap(base, results, hostSources) {
  const robots = await followChain(`${base}/robots.txt`);
  const robotsFinal = robots.at(-1);
  results.push(checkReachability("/robots.txt", robotsFinal.status, robotsFinal.headers.get("content-type"), false, robots.length > 1));
  if (robotsFinal.status === 200) results.push(...checkRobotsTxt(robotsFinal.text, robotsFinal.url));
  const sitemap = await followChain(`${base}/sitemap.xml`);
  const final = sitemap.at(-1);
  results.push(checkReachability("/sitemap.xml", final.status, final.headers.get("content-type"), false, sitemap.length > 1));
  if (final.status !== 200) return;
  const parsed = checkSitemapXml(final.text, final.url);
  results.push(...parsed.results);
  const listed = parsed.urls.slice(0, SITEMAP_FETCH_CAP);
  if (parsed.urls.length > listed.length) results.push({ name: "sitemap.xml: fetch cap", status: "WARN", detail: `only the first ${SITEMAP_FETCH_CAP} of ${parsed.urls.length} URLs were fetched` });
  const bad = [];
  for (const entry of listed) {
    const hit = await request(entry);
    if (hit.status !== 200) bad.push(`${entry} -> ${hit.status || hit.error}${hit.location ? ` (${hit.location})` : ""}`);
    const host = safeUrl(entry)?.host;
    if (host) hostSources.push({ source: "sitemap loc", host });
  }
  results.push(bad.length ? { name: "sitemap.xml: URLs", status: "FAIL", detail: `${bad.length} of ${listed.length} not a direct 200: ${bad.slice(0, 5).join("; ")}` } : { name: "sitemap.xml: URLs", status: "PASS", detail: `${listed.length} URL(s) all return 200 with no redirect` });
}

async function auditOldUrls(base, oldUrls, results) {
  const baseHost = new URL(base).host;
  for (const path of oldUrls) results.push(checkRedirectChain(path, await followChain(base + path), baseHost));
}

async function auditHosts(base, servingHost, hostSources, results) {
  const variants = hostVariants(new URL(base).hostname);
  if (!variants) {
    results.push({ name: "host variants", status: "PASS", detail: `skipped: ${new URL(base).hostname} is not a registrable apex/www host` });
    if (servingHost) results.push(...checkHostConsistency([], hostSources, servingHost));
    return;
  }
  const protocol = new URL(base).protocol;
  const seen = [];
  for (const host of [variants.apex, variants.www]) {
    const hit = await request(`${protocol}//${host}/`);
    seen.push({ host, status: hit.status, location: hit.location });
  }
  results.push(...checkHostConsistency(seen, servingHost ? hostSources : [], servingHost ?? ""));
}

export async function runChecks(opts) {
  const results = [];
  const probe = await request(`${opts.baseUrl}/`);
  if (probe.status === 0) return [{ name: "reach server", status: "FAIL", detail: `${opts.baseUrl} unreachable: ${probe.error}` }];
  const hostSources = [];
  const servingHost = await auditPages(opts.baseUrl, results, hostSources);
  await auditRobotsAndSitemap(opts.baseUrl, results, hostSources);
  await auditOldUrls(opts.baseUrl, opts.oldUrls, results);
  await auditHosts(opts.baseUrl, servingHost, hostSources, results);
  return results;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.baseUrl || !/^https?:\/\//i.test(opts.baseUrl)) {
    process.stderr.write("Usage: node scripts/seo-audit.mjs <baseUrl> [--json] [--sample-old-urls=hoops,hoops/players/lebron-james]\n");
    process.exit(2);
  }
  const results = await runChecks(opts);
  const code = exitCodeFor(results);
  const counts = { PASS: 0, WARN: 0, FAIL: 0 };
  for (const item of results) counts[item.status] += 1;
  if (opts.json) process.stdout.write(`${JSON.stringify({ baseUrl: opts.baseUrl, ok: code === 0, counts, results }, null, 2)}\n`);
  else {
    for (const item of results) process.stdout.write(`${item.status.padEnd(4)}  ${item.name} - ${item.detail}\n`);
    process.stdout.write(`\n${counts.PASS} passed, ${counts.WARN} warnings, ${counts.FAIL} failed. ${code === 0 ? "No SEO regressions found." : "SEO regressions found; see the FAIL lines."}\n`);
  }
  process.exit(code);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
