/**
 * Pure parsers for the profile fields on a Basketball-Reference player page. No network here.
 * Policy and approval: docs/DATA_FRESHNESS.md (profile collection). A field the page does not show is null, never guessed.
 */

export interface ParsedProfile {
  heightIn: number | null;
  weightLb: number | null;
  /** YYYY-MM-DD from the data-birth attribute. */
  born: string | null;
  draftYear: number | null;
  /** Round number, or "U" when the bio block has no Draft line (undrafted), or null when the page has no bio block. */
  draftRound: number | "U" | null;
  draftPick: number | null;
  draftTeam: string | null;
  ppg: number | null;
  rpg: number | null;
  apg: number | null;
  games: number | null;
}

const decode = (text: string): string => text.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_m, d: string) => String.fromCodePoint(Number(d)));
const stripTags = (html: string): string => decode(html.replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();

/** The bio block (`div#meta`), cut before the bling list so jersey and award text cannot match. */
export function metaBlock(html: string): string | null {
  const start = html.search(/<div[^>]+id="meta"/);
  if (start < 0) return null;
  const rest = html.slice(start);
  const end = rest.search(/<ul[^>]+id="bling"|<!-- div#meta -->/);
  return end > 0 ? rest.slice(0, end) : rest.slice(0, 20000);
}

/** "6-11" becomes 83. Null for a missing or malformed height. */
export function parseHeightIn(meta: string): number | null {
  const m = /<span>\s*(\d)-(\d{1,2})\s*<\/span>/.exec(meta);
  if (!m) return null;
  const inches = Number(m[2]);
  return inches > 11 ? null : Number(m[1]) * 12 + inches;
}

export function parseWeightLb(meta: string): number | null {
  const m = /<span>\s*(\d{2,3})\s*lb\s*<\/span>/.exec(meta);
  return m ? Number(m[1]) : null;
}

export function parseBorn(html: string): string | null {
  const m = /data-birth="(\d{4}-\d{2}-\d{2})"/.exec(html);
  return m ? (m[1] as string) : null;
}

export interface DraftLine { round: number | "U" | null; pick: number | null; year: number | null; team: string | null }

/**
 * The `Draft:` line, for example "Cleveland Cavaliers, 1st round (1st pick, 1st overall), 2003 NBA Draft".
 * No Draft line in a page that has a bio block means BBR lists the player as undrafted: round "U", no year, pick or team.
 * A territorial pick keeps its round and year but has no pick number.
 */
export function parseDraft(meta: string | null): DraftLine {
  if (meta === null) return { round: null, pick: null, year: null, team: null };
  const m = /<strong>\s*Draft:?\s*<\/strong>([\s\S]*?)<\/p>/i.exec(meta);
  if (!m) return { round: "U", pick: null, year: null, team: null };
  const body = m[1] as string;
  const text = stripTags(body);
  const round = /(\d+)(?:st|nd|rd|th)\s+round/i.exec(text);
  const pick = /\((?:[^)]*?)(\d+)(?:st|nd|rd|th)\s+pick/i.exec(text);
  const year = /(\d{4})\s+(?:NBA|BAA)\s+Draft/i.exec(text);
  const team = /^\s*<a[^>]*>([^<]+)<\/a>/i.exec(body.trim());
  return { round: round ? Number(round[1]) : null, pick: pick ? Number(pick[1]) : null, year: year ? Number(year[1]) : null, team: team ? decode(team[1] as string).trim() : null };
}

interface CareerLine { games: number | null; ppg: number | null; rpg: number | null; apg: number | null }
const EMPTY_CAREER: CareerLine = { games: null, ppg: null, rpg: null, apg: null };
const num = (text: string | undefined): number | null => {
  const m = /^-?\d+(?:\.\d+)?$/.exec((text ?? "").replace(/,/g, "").trim());
  return m ? Number(m[0]) : null;
};

/**
 * Source of truth: the Career row of the regular-season per-game table (`<tr id="per_game_stats.Yrs">`, label "23 Yrs", in the tfoot).
 * Cells are read by data-stat (games, pts_per_g, trb_per_g, ast_per_g). The stats pullout (Career column, last `<p>` of each stat)
 * is only a fallback for a field the table row did not give. The playoffs table has a different id and is never read.
 */
export function parseCareerFromTable(html: string): CareerLine {
  const start = html.search(/<table[^>]+id="per_game(?:_stats)?"/);
  if (start < 0) return EMPTY_CAREER;
  const table = html.slice(start, html.indexOf("</table>", start) < 0 ? undefined : html.indexOf("</table>", start));
  for (const row of table.matchAll(/<tr[^>]*>[\s\S]*?<\/tr>/g)) {
    const markup = row[0];
    const label = /<th[^>]+data-stat="year_id"[^>]*>([\s\S]*?)<\/th>/.exec(markup);
    const careerRow = /<tr[^>]+id="per_game(?:_stats)?\.Yrs"/.test(markup) || (label !== null && /^(?:Career|\d+\s+Yrs?)$/i.test(stripTags(label[1] as string)));
    if (!careerRow) continue;
    const cells = new Map<string, string>();
    for (const cell of markup.matchAll(/<t[dh][^>]+data-stat="([a-z0-9_]+)"[^>]*>([\s\S]*?)<\/t[dh]>/g)) cells.set(cell[1] as string, stripTags(cell[2] as string));
    return { games: num(cells.get("games")), ppg: num(cells.get("pts_per_g")), rpg: num(cells.get("trb_per_g")), apg: num(cells.get("ast_per_g")) };
  }
  return EMPTY_CAREER;
}

export function parseCareerFromPullout(html: string): CareerLine {
  const start = html.indexOf('class="stats_pullout"');
  if (start < 0) return EMPTY_CAREER;
  const block = html.slice(start, start + 6000);
  const last = (abbr: string): number | null => {
    const m = new RegExp(`<strong>${abbr}</strong></span>((?:\\s*<p>[^<]*</p>)+)`).exec(block);
    if (!m) return null;
    const values = [...(m[1] as string).matchAll(/<p>([^<]*)<\/p>/g)].map((p) => p[1]);
    return num(values[values.length - 1]);
  };
  return { games: last("G"), ppg: last("PTS"), rpg: last("TRB"), apg: last("AST") };
}

export function parseCareer(html: string): CareerLine {
  const table = parseCareerFromTable(html);
  const pullout = parseCareerFromPullout(html);
  return { games: table.games ?? pullout.games, ppg: table.ppg ?? pullout.ppg, rpg: table.rpg ?? pullout.rpg, apg: table.apg ?? pullout.apg };
}

export function parseProfile(html: string): ParsedProfile {
  const meta = metaBlock(html);
  const draft = parseDraft(meta);
  const career = parseCareer(html);
  return {
    heightIn: meta ? parseHeightIn(meta) : null,
    weightLb: meta ? parseWeightLb(meta) : null,
    born: parseBorn(html),
    draftYear: draft.year, draftRound: draft.round, draftPick: draft.pick, draftTeam: draft.team,
    ...career,
  };
}
