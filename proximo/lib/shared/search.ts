import { prefixEdits } from "./fuzzy";

export interface SearchItem { id: string; n: string; q: string; p: number; y: [number, number]; t: string; g: "G" | "F" | "C"; w: number }

/**
 * Search folding: accent-insensitive, lowercase, hyphens become spaces ("Karl-Anthony" -> "karl anthony"),
 * and apostrophes/periods vanish ("O'Neal" -> "oneal", "P.J." -> "pj"). The index stores both this and the
 * plain fold, so "oneal", "o neal", "pj tucker" and "p j tucker" all find their player.
 */
export const foldForSearch = (s: string): string =>
  s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['\u2019.]/g, "").replace(/[^a-zA-Z0-9\s]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
export const foldPlain = (s: string): string =>
  s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9\s]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();

export interface SearchResult { items: SearchItem[]; /** true when nothing matched as typed and every hit is a spelling correction */ fuzzy: boolean }

/** Spelling-forgiving score for one name form, or 0. All tokens must land; each edit costs a little rank. */
function fuzzyScore(name: string, words: string[], tokens: string[], compact: string): number {
  let edits = 0;
  for (const t of tokens) {
    let best: number | null = null;
    for (const w of words) {
      const e = prefixEdits(t, w);
      if (e !== null && (best === null || e < best)) best = e;
      if (best === 0) break;
    }
    if (best === null) { edits = -1; break; }
    edits += best;
  }
  if (edits > 0) return 56 - 6 * edits;
  // Spaces in the wrong place or missing ("lebronjames", "de mar derozan"): compare with the spaces taken out.
  const flat = name.replace(/ /g, "");
  if (compact.length >= 5) {
    if (flat.startsWith(compact)) return 60;
    const e = prefixEdits(compact, flat);
    if (e !== null) return 50 - 6 * e;
  }
  return 0;
}

/** Prefix-aware, accent-insensitive search over name + aliases, forgiving typos. Pure so it is unit-testable. */
/** Score as typed: whole name, name prefix, a full surname, every token starting a word, or a long inner substring. */
function exactScore(name: string, words: string[], f: string, tokens: string[]): number {
  if (name === f) return 100;
  // A complete surname ("jordan", "james") finds the famous player before first names that merely start with it
  if (tokens.length === 1 && words.length > 1 && words[words.length - 1] === f) return 92;
  if (name.startsWith(f)) return 90;
  if (tokens.every((t) => words.some((w) => w.startsWith(t)))) return 70;
  if (f.length >= 4 && name.includes(f)) return 40;
  return 0;
}

type Scorer = (name: string, words: string[], f: string, tokens: string[]) => number;

/** Name forms and their words, split once per index rather than on every keystroke. */
const prepared = new WeakMap<SearchItem, { name: string; words: string[] }[]>();
const formsOf = (item: SearchItem): { name: string; words: string[] }[] => {
  let cached = prepared.get(item);
  if (!cached) { cached = item.q.split("|").map((name) => ({ name, words: name.split(" ") })); prepared.set(item, cached); }
  return cached;
};

function scoreAll(items: SearchItem[], forms: string[], scorer: Scorer): { item: SearchItem; s: number }[] {
  const out: { item: SearchItem; s: number }[] = [];
  for (const item of items) {
    const names = formsOf(item);
    let best = 0;
    for (let k = 0; k < names.length; k++) {
      const { name, words } = names[k] as { name: string; words: string[] };
      for (const f of forms) {
        let s = scorer(name, words, f, f.split(" ").filter(Boolean));
        if (s > 0 && k >= item.p) s -= 8; // alias hits rank just below real-name hits
        best = Math.max(best, s);
      }
    }
    if (best > 0) out.push({ item, s: best + item.w / 100 });
  }
  return out.sort((a, b) => b.s - a.s || a.item.n.localeCompare(b.item.n));
}

/**
 * Prefix-aware, accent-insensitive search over name + aliases. Matches as typed come first; when there are fewer than
 * `fillTo` of them, spelling corrections fill the list after them (they never outrank a real match). Pure, unit-testable.
 */
export function searchPlayersWithMeta(items: SearchItem[], query: string, limit = 7, fillTo = 7): SearchResult {
  const q = foldForSearch(query);
  const qPlain = foldPlain(query);
  if (q.length < 2) return { items: [], fuzzy: false };
  const forms = q === qPlain ? [q] : [q, qPlain];
  const exact = scoreAll(items, forms, exactScore);
  if (exact.length >= Math.min(limit, fillTo)) return { items: exact.slice(0, limit).map((r) => r.item), fuzzy: false };
  const seen = new Set(exact.map((r) => r.item.id));
  const corrections = scoreAll(items.filter((item) => !seen.has(item.id)), forms, (name, words, f, tokens) => fuzzyScore(name, words, tokens, f.replace(/ /g, "")));
  return { items: [...exact, ...corrections].slice(0, limit).map((r) => r.item), fuzzy: exact.length === 0 && corrections.length > 0 };
}

export function searchPlayers(items: SearchItem[], query: string, limit = 7): SearchItem[] {
  return searchPlayersWithMeta(items, query, limit).items;
}

export const yearsLabel = (y: [number, number]): string => `${y[0]}\u2013${y[1] + 1}`;
