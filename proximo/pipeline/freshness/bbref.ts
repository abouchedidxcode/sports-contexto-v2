import { nameKey } from "../lib/text";

/**
 * Pure helpers for the Basketball-Reference (BBR) current-team check. No network here.
 * Method documented in docs/data/ROSTER_SPOTCHECK_3.md; policy in docs/DATA_FRESHNESS.md.
 */

export const USER_AGENT = "ProximoHoopsDataCheck/1.0 (owner-approved; contact via github.com/crock33/sports-contexto)";
export const BBR_ORIGIN = "https://www.basketball-reference.com";

/** BBR team code to the franchise code used by the pack (ledger franchise lineage, e.g. Sonics become OKC). */
export const BBR_TO_FRANCHISE: Readonly<Record<string, string>> = {
  ATL: "ATL", BOS: "BOS", BRK: "BKN", CHI: "CHI", CHO: "CHA", CLE: "CLE", DAL: "DAL", DEN: "DEN", DET: "DET", GSW: "GSW",
  HOU: "HOU", IND: "IND", LAC: "LAC", LAL: "LAL", MEM: "MEM", MIA: "MIA", MIL: "MIL", MIN: "MIN", NOP: "NOP", NYK: "NYK",
  OKC: "OKC", ORL: "ORL", PHI: "PHI", PHO: "PHX", POR: "POR", SAC: "SAC", SAS: "SAS", TOR: "TOR", UTA: "UTA", WAS: "WAS",
  // Historical or alternate codes that can appear on older pages.
  NJN: "BKN", BKN: "BKN", CHA: "CHA", CHH: "CHA", PHX: "PHX", NOH: "NOP", NOK: "NOP", SEA: "OKC", VAN: "MEM", WSB: "WAS",
  SDC: "LAC", BUF: "LAC", KCK: "SAC", SFW: "GSW", PHW: "GSW", NOJ: "UTA", MNL: "LAL",
};

export type TeamMapping = { status: "ok"; franchise: string } | { status: "unknown-team"; code: string };

export function mapTeamCode(code: string): TeamMapping {
  const franchise = BBR_TO_FRANCHISE[code.trim().toUpperCase()];
  return franchise ? { status: "ok", franchise } : { status: "unknown-team", code };
}

export interface ParsedPage {
  name: string | null;
  /** Start year of the first NBA season on the page (1996 for 1996-97), or null when no season table is found. */
  firstSeason: number | null;
  /** Raw BBR code from the `Team:` header, or null when the header has no team (retired, unsigned, between teams). */
  teamCode: string | null;
}

const decode = (text: string): string => text.replace(/&amp;/g, "&").replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_m, d: string) => String.fromCodePoint(Number(d)));
const stripTags = (html: string): string => decode(html.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();

export function parseName(html: string): string | null {
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  if (h1) { const text = stripTags(h1[1] as string).replace(/\s+Stats(?:,.*)?$/i, ""); if (text) return text; }
  const og = /<meta[^>]+property="og:title"[^>]+content="([^"]*)"/i.exec(html);
  if (og) { const text = decode(og[1] as string).replace(/\s+Stats.*$/i, "").trim(); if (text) return text; }
  return null;
}

export function parseFirstSeason(html: string): number | null {
  const years: number[] = [];
  // Rows with "Did not play" (for example a year in another pro league) carry no NBA season and are skipped.
  for (const m of html.matchAll(/<tr[^>]+id="(?:per_game_stats|totals_stats|per_game|totals)\.(\d{4})"[^>]*>([\s\S]*?)<\/tr>/g)) if (!/did not play/i.test(m[2] as string)) years.push(Number(m[1]) - 1);
  if (years.length === 0) for (const m of html.matchAll(/data-stat="year_id"[^>]*>(?:<a[^>]*>)?(\d{4})-\d{2}/g)) years.push(Number(m[1]));
  return years.length ? Math.min(...years) : null;
}

/** The `Team:` header line. A page with no linked team after `Team:` yields null (status none upstream). */
export function parseTeamCode(html: string): string | null {
  const m = /<strong>\s*Team:?\s*<\/strong>\s*:?\s*(?:<span[^>]*>\s*)?<a[^>]+href=["']\/teams\/([A-Z]{3})\//.exec(html);
  return m ? (m[1] as string) : null;
}

export function parsePlayerPage(html: string): ParsedPage {
  return { name: parseName(html), firstSeason: parseFirstSeason(html), teamCode: parseTeamCode(html) };
}

/** True for a Cloudflare challenge, captcha or an empty body: the whole run must stop. */
export function isBlockPage(html: string): boolean {
  if (html.trim() === "") return true;
  return /just a moment|cf-chl|challenge-platform|cf-browser-verification|captcha|attention required|access denied|you have been blocked/i.test(html.slice(0, 20000));
}

export function isBlockStatus(status: number): boolean {
  return status === 403 || status === 429;
}

const NAME_SUFFIX = /\b(jr|sr|ii|iii|iv|v)\b\.?/gi;
const GENERATIONAL = /\b(jr|sr|ii|iii|iv)\b\.?\s*$/i;
const letters = (text: string): string => text.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z]/g, "").toLowerCase();

/**
 * BBR id pattern: first 5 letters of the last name + first 2 of the first name + 01..04.
 * Generational suffixes (Jr., II, III) are dropped before building the stem. Because the father usually owns 01,
 * a generational name tries 02 first, then 01, 03, 04. Everything is verified against the page before trust.
 */
export function candidateIds(fullName: string): string[] {
  const base = fullName.replace(NAME_SUFFIX, " ").replace(/\s+/g, " ").trim();
  const parts = base.split(" ");
  const first = parts[0] ?? "";
  const last = parts.slice(1).join("") || first;
  const stem = letters(last).slice(0, 5) + letters(first).slice(0, 2);
  if (stem.length < 3) return [];
  const order = GENERATIONAL.test(fullName.trim()) ? [2, 1, 3, 4] : [1, 2, 3, 4];
  return order.map((n) => `${stem}${String(n).padStart(2, "0")}`);
}

export function playerUrl(id: string): string | null {
  return /^[a-z]+\d{2}$/.test(id) ? `${BBR_ORIGIN}/players/${id.charAt(0)}/${id}.html` : null;
}

export const isAllowedUrl = (url: string): boolean => /^https:\/\/www\.basketball-reference\.com\/players\/[a-z]\/[a-z]+\d{2}\.html$/.test(url);

export interface PackIdentity { name: string; debut: number }
export type IdentityResult = { ok: true } | { ok: false; reason: string };

/** Page name must match the pack name (diacritics and suffixes folded) and the first season must be within one year of the pack debut (draft-year convention). */
export function verifyIdentity(page: ParsedPage, player: PackIdentity): IdentityResult {
  if (!page.name) return { ok: false, reason: "page name not found" };
  if (nameKey(page.name) !== nameKey(player.name)) return { ok: false, reason: `page name ${page.name}` };
  if (page.firstSeason === null) return { ok: false, reason: "first season not found" };
  if (Math.abs(page.firstSeason - player.debut) > 1) return { ok: false, reason: `first season ${page.firstSeason} vs debut ${player.debut}` };
  return { ok: true };
}

export interface RobotsVerdict { allowed: boolean; rule: string | null }

/** Minimal robots.txt reading: does a group for `*` or our product token disallow /players/ ? Allow wins on a longer match. */
export function robotsAllowsPlayers(robots: string, agent: string = "ProximoHoopsDataCheck"): RobotsVerdict {
  const target = "/players/x/abcde01.html";
  let best: { allow: boolean; len: number; rule: string } | null = null;
  let applies = false;
  let inGroupHeader = false;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = (m[1] as string).toLowerCase();
    const value = (m[2] as string).trim();
    if (key === "user-agent") {
      if (!inGroupHeader) applies = false;
      inGroupHeader = true;
      if (value === "*" || agent.toLowerCase().startsWith(value.toLowerCase())) applies = true;
      continue;
    }
    inGroupHeader = false;
    if (!applies || (key !== "disallow" && key !== "allow") || value === "") continue;
    const pattern = value.replace(/\$$/, "");
    const matcher = new RegExp(`^${pattern.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}${value.endsWith("$") ? "$" : ""}`);
    if (!matcher.test(target)) continue;
    if (!best || pattern.length >= best.len) best = { allow: key === "allow", len: pattern.length, rule: `${key}: ${value}` };
  }
  return best && !best.allow ? { allowed: false, rule: best.rule } : { allowed: true, rule: null };
}
