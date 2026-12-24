import { careerPath } from "../../engine/hints";
import { teamNameAt } from "../../engine/franchises";
import type { Context, Joined } from "./context";
import type { Claim, Corroboration } from "./types";
import { isRecent, noticeability, seasonCount } from "./shared";

const ABA_ERA_NBA = ["BKN", "DEN", "IND", "SAS"];
const ABA_NAMES: Record<string, string> = { BKN: "New York Nets", DEN: "Denver Rockets/Nuggets", IND: "Pacers", SAS: "Dallas/Texas Chaparrals" };

/** Mirrors pipeline/build.ts: the ledger (1970-71 on, NBA only) cannot know these seasons. */
const ledgerCannotKnow = (fr: string, year: number): boolean => year < 1970 || fr.startsWith("ABA-") || (ABA_ERA_NBA.includes(fr) && year <= 1975);

export function editorialYears(ctx: Context, j: Joined): Map<string, [number, string]> {
  const ledger = j.player.nbaId ? ctx.ledgerKeys.get(j.player.nbaId) : undefined;
  const out = new Map<string, [number, string]>();
  for (const s of j.row.extraStints) for (let y = s.from; y <= s.to; y++) {
    const key = `${y}|${s.franchise}`;
    if (ledger && !ledgerCannotKnow(s.franchise, y)) continue;
    out.set(key, [y, s.franchise]);
  }
  return out;
}

function partnersFor(ctx: Context, j: Joined, years: [number, string][]): string {
  const keys = new Set(years.map(([y, f]) => `${y}|${f}`));
  const names: { name: string; stature: number; seasons: number }[] = [];
  ctx.u.players.forEach((q, i) => {
    if (i === j.idx || !q.guessable || !q.stints.some(([y, f]) => keys.has(`${y}|${f}`))) return;
    names.push({ name: q.name, stature: q.stature, seasons: ctx.u.teammates[j.idx]?.get(i)?.seasons ?? 0 });
  });
  const strong = names.filter((n) => n.seasons >= 3).length;
  const top = names.sort((a, b) => b.stature - a.stature).slice(0, 4).map((n) => `${n.name} (${n.seasons})`).join(", ");
  return names.length === 0 ? "no guessable teammates in these seasons" : `${names.length} guessable roster-mates (${strong} with 3+ shared seasons = chain-link eligible); top: ${top}`;
}

export function stintClaims(ctx: Context, j: Joined): Claim[] {
  const out: Claim[] = [];
  const ledger = j.player.nbaId ? ctx.ledgerKeys.get(j.player.nbaId) : undefined;
  const edYears = editorialYears(ctx, j);
  for (const s of j.row.extraStints) {
    const years: [number, string][] = [];
    for (let y = s.from; y <= s.to; y++) if (edYears.has(`${y}|${s.franchise}`)) years.push([y, s.franchise]);
    const all = Array.from({ length: s.to - s.from + 1 }, (_v, i): [number, string] => [s.from + i, s.franchise]);
    let c: Corroboration = "n-a";
    let evidence = "";
    const inLedger = all.filter(([y, f]) => ledger?.has(`${y}|${f}`)).length;
    const nbaRange = all.filter(([y, f]) => !ledgerCannotKnow(f, y));
    if (!ledger && nbaRange.length > 0) { c = "no"; evidence = `player has no ledger record at all, yet claims ${nbaRange.length} NBA seasons in ledger range`; }
    else if (ledger && nbaRange.length > 0) { const hit = nbaRange.filter(([y, f]) => ledger.has(`${y}|${f}`)).length; c = hit === nbaRange.length ? "yes" : "no"; evidence = `ledger holds ${hit} of ${nbaRange.length} in-range seasons`; }
    else evidence = "seasons outside ledger scope (pre-1970 or ABA); only a human lookup can confirm";
    if (inLedger > 0 && nbaRange.length === 0) evidence += `; ledger unexpectedly has ${inLedger}`;
    if (ABA_ERA_NBA.includes(s.franchise) && s.from <= 1975) evidence += `; ABA-era seasons display as the modern NBA name '${teamNameAt(s.franchise, s.from)}' (real ABA team: ${ABA_NAMES[s.franchise]})`;
    const claimed = `${s.franchise}:${s.from}-${s.to}`;
    const unknowable = years.length;
    const notSurfaced = ledger !== undefined && unknowable === 0;
    const shown = notSurfaced ? `NOT surfaced: build keeps the ledger for these seasons, so if the ledger is missing a season (mid-season trade or lockout year?) the career-path hint and reveal team list may OMIT '${teamNameAt(s.franchise, s.from)}' or a season` : `hint 2 career path + answer-reveal team list as '${teamNameAt(s.franchise, s.from)}'${s.franchise.startsWith("ABA-") ? " (ABA-: omitted from lists, but creates roster links)" : ""}; creates teammate links: ${partnersFor(ctx, j, unknowable > 0 ? years : all)}`;
    const surfaced = unknowable > 0 || !ledger;
    const score = surfaced ? 52 + noticeability(j.player) + (c === "no" ? 45 : 0) + Math.min(10, unknowable) : 40 + noticeability(j.player) + (c === "no" ? 20 : 0);
    out.push({
      player: j.player.name, playerId: j.player.id, field: "extra stint", claimed, shown, corroborated: c, evidence,
      checklist: `Basketball-Reference team-by-season table: confirm ${s.franchise} (as ${teamNameAt(s.franchise, s.from)}) membership each season ${s.from}-${s.to}, including mid-season trades and the era team name; list teammates in 2-3 sample seasons`,
      score: Math.round(score), recent: isRecent(j.player),
    });
  }
  return out;
}

export function eraClaim(ctx: Context, j: Joined): Claim[] {
  const ed = editorialYears(ctx, j);
  const p = j.player;
  const years = [...ed.values()].map(([y]) => y);
  const setsEdge = years.length > 0 && (Math.min(...years) <= p.debut || Math.max(...years) >= p.last);
  const mismatch = j.row.debut !== p.debut || (j.row.last !== null && j.row.last !== p.last);
  if (!setsEdge && !mismatch) return [];
  const claimed = `${p.debut}-${p.active ? "present" : p.last + 1}`;
  return [{
    player: p.name, playerId: p.id, field: "debut/last (derived from editorial stints)", claimed,
    shown: `every answer reveal ('${claimed}'), hint 1 decade text (debuted in the ${Math.floor(p.debut / 10) * 10}s), carryover opener`,
    corroborated: mismatch && !setsEdge ? "no" : "n-a", evidence: `${seasonCount(p)} seasons; editorial row says debut ${j.row.debut}${j.row.last ? ` last ${j.row.last}` : ""}, pack derives ${p.debut}-${p.last}${mismatch ? " (DIFFER)" : ""}; ${setsEdge ? "ledger cannot cover" : "ledger-derived values disagree with the editorial row (ledger wins in the build, so the reveal card shows the pack value)"}`,
    checklist: "Basketball-Reference: first and last NBA/BAA season; confirm decade and the 'last season + 1' year shown on reveal",
    score: Math.round(70 + noticeability(p) + (mismatch ? 45 : 0)), recent: isRecent(p),
  }];
}

export function careerPathClaim(ctx: Context, j: Joined): Claim[] {
  if (editorialYears(ctx, j).size === 0) return [];
  const p = j.player;
  return [{
    player: p.name, playerId: p.id, field: "career path (era-named team list)", claimed: careerPath(p),
    shown: "hint 2 (Career path), shown verbatim", corroborated: "n-a",
    evidence: "built from ledger plus editorial stints; ledger cannot cover the editorial seasons",
    checklist: "Check team order, era names (Royals/Braves/SuperSonics/Bullets/Nationals), and that no team is missing or extra",
    score: Math.round(66 + noticeability(p)), recent: isRecent(p),
  }];
}
