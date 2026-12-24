#!/usr/bin/env node
/**
 * Tell IndexNow search engines (Bing and partners) which public pages changed.
 *
 *   node scripts/indexnow.mjs --files=<newline or comma separated repo paths>   submit the pages those files render
 *   node scripts/indexnow.mjs --paths=/,/how-to-play                            submit specific pages
 *   add --dry-run to print the payload without sending it
 *
 * The key is public by design: it only proves we control the host, by matching the file served from /public.
 * Only submit pages whose content changed; IndexNow asks sites not to resend unchanged URLs.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const SITE = "https://playproximo.com";
export const KEY = "73c58421e5cdc3d92c06cf3f9d6cebd3";
export const ENDPOINT = "https://api.indexnow.org/indexnow";
const TIMEOUT_MS = 15_000;
const playerFile = JSON.parse(readFileSync(new URL("../data/pack/player-pages.json", import.meta.url), "utf8"));
const PLAYER_PAGES = ["/hoops/players", ...playerFile.pages.map((page) => `/hoops/players/${page.slug}`)];
const ALL_PAGES = ["/", "/how-to-play", "/games-like-poeltl", ...PLAYER_PAGES, "/legal"];

/** Which public pages each source file renders. The daily chain is not in the HTML, so a new puzzle is not a page change. */
export const PAGE_SOURCES = [
  { pattern: /^proximo\/(app\/page\.tsx|components\/arcade\/TitleScreen\.tsx)$/, pages: ["/"] },
  { pattern: /^proximo\/(app\/how-to-play\/|lib\/seo\/faq\.ts$)/, pages: ["/how-to-play"] },
  { pattern: /^proximo\/app\/legal\//, pages: ["/legal"] },
  { pattern: /^proximo\/app\/games-like-poeltl\//, pages: ["/games-like-poeltl"] },
  { pattern: /^proximo\/(app\/hoops\/players\/|components\/players\/|lib\/seo\/playerPages\.ts$|data\/pack\/player-pages\.json$)/, pages: PLAYER_PAGES },
  { pattern: /^proximo\/components\/seo\/PageShell\.tsx$/, pages: ALL_PAGES.filter((page) => page !== "/") },
  { pattern: /^proximo\/(app\/layout\.tsx|lib\/seo\/site\.ts)$/, pages: ALL_PAGES },
];

export function pagesForFiles(files) {
  const pages = new Set(PAGE_SOURCES.filter((source) => files.some((file) => source.pattern.test(file))).flatMap((source) => source.pages));
  return ALL_PAGES.filter((page) => pages.has(page));
}

const splitList = (value) => value.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);

export function parseArgs(argv) {
  const value = (name) => argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3) ?? "";
  const paths = splitList(value("paths")).map((item) => `/${item.replace(/^\/+/, "")}`);
  return { dryRun: argv.includes("--dry-run"), pages: [...new Set([...paths, ...pagesForFiles(splitList(value("files")))])] };
}

export function buildPayload(pages) {
  return { host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: pages.map((page) => `${SITE}${page}`) };
}

/** 200 is accepted; 202 is accepted while the key is still being checked. */
export const isAccepted = (status) => status === 200 || status === 202;

export async function submit(pages, fetcher = fetch) {
  const payload = buildPayload(pages);
  const keyFile = await fetcher(payload.keyLocation, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!keyFile.ok || (await keyFile.text()).trim() !== KEY) return { ok: false, detail: `key file is not live at ${payload.keyLocation} (HTTP ${keyFile.status})` };
  const response = await fetcher(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return { ok: isAccepted(response.status), detail: `IndexNow answered HTTP ${response.status} for ${payload.urlList.join(", ")}` };
}

async function main() {
  const { dryRun, pages } = parseArgs(process.argv.slice(2));
  if (pages.length === 0) {
    process.stdout.write("No public page changed; nothing to submit.\n");
    return;
  }
  if (dryRun) {
    process.stdout.write(`${JSON.stringify(buildPayload(pages), null, 2)}\n`);
    return;
  }
  const result = await submit(pages);
  process.stdout.write(`${result.detail}\n`);
  if (!result.ok) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
