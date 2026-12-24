import { explain } from "../../engine/explain";
import { Universe } from "../../engine/similarity";
import type { Player } from "../../engine/types";
import { ledgerPlayers, type LedgerPlayer } from "./editorialMatch";
import { finding, seasonLabel, type Finding, type Inputs, type LedgerRow } from "./types";
import { nameKey } from "../lib/text";

export interface TesterSection { title: string; lines: string[] }

const rowsText = (p: LedgerPlayer): string => [...p.rows].sort((a, b) => a[2] - b[2]).map((r: LedgerRow) => `${seasonLabel(r[2])} ${r[3]}`).join(", ");
const find = (players: Map<number, LedgerPlayer>, name: string, firstNear?: number): LedgerPlayer | undefined =>
  [...players.values()].find((p) => nameKey(p.name) === nameKey(name) && (firstNear === undefined || Math.abs(p.first - firstNear) <= 2));

function pairLines(inp: Inputs, u: Universe, a: LedgerPlayer, b: LedgerPlayer): string[] {
  const sharedRows = a.rows.filter((r) => b.rows.some((s) => s[2] === r[2] && s[3] === r[3]));
  const shared = sharedRows.map((r) => `${seasonLabel(r[2])} ${r[3]}`);
  const la = inp.legacy.find((x) => x.nbaId === String(a.id));
  const lb = inp.legacy.find((x) => x.nbaId === String(b.id));
  const tab = inp.pairs.find(([x, y]) => (x === la?.legacyId && y === lb?.legacyId) || (x === lb?.legacyId && y === la?.legacyId));
  const ledgerSeasons = sharedRows.map((r) => r[2]);
  const tableOnly = (tab?.[2] ?? []).filter((y) => !ledgerSeasons.includes(y));
  const ledgerOnly = ledgerSeasons.filter((y) => !(tab?.[2] ?? []).includes(y));
  const pa = inp.pack.players.find((p) => p.nbaId === String(a.id));
  const pb = inp.pack.players.find((p) => p.nbaId === String(b.id));
  const edge = pa && pb ? u.teammates[u.indexById.get(pa.id) as number]?.get(u.indexById.get(pb.id) as number) : undefined;
  return [
    `ledger shared team-seasons: ${shared.length ? shared.join(", ") : "none"}`,
    `teammate-pairs.json row: ${tab ? `seasons ${tab[2].map(seasonLabel).join(", ")} games ${tab[3]} franchises ${tab[5].join("/")}` : "no row"}`,
    `table-only seasons: ${tableOnly.map(seasonLabel).join(", ") || "none"}; ledger-only seasons: ${ledgerOnly.map(seasonLabel).join(", ") || "none"}`,
    `pack teammate edge: ${edge ? `${edge.seasons} season(s)` : "none"}`,
  ];
}

export function testerSections(inp: Inputs): { sections: TesterSection[]; findings: Finding[] } {
  const players = ledgerPlayers(inp.ledger);
  const u = new Universe(inp.pack);
  const sections: TesterSection[] = [];
  const findings: Finding[] = [];
  const hard = find(players, "Anfernee Hardaway");
  const jr = find(players, "Jason Richardson");
  if (hard && jr) {
    const lines = [`Hardaway ledger rows (${hard.rows.length}): ${rowsText(hard)}`, `Richardson ledger rows (${jr.rows.length}): ${rowsText(jr)}`, ...pairLines(inp, u, hard, jr)];
    const ph = inp.pack.players.find((p) => p.nbaId === String(hard.id)) as Player;
    const pj = inp.pack.players.find((p) => p.nbaId === String(jr.id)) as Player;
    const overlap = Math.max(0, Math.min(ph.last, pj.last) - Math.max(ph.debut, pj.debut) + 1);
    lines.push(`pack career spans: Hardaway ${ph.debut}-${ph.last}, Richardson ${pj.debut}-${pj.last}; calendar overlap ${overlap} season(s)`);
    const hi = u.indexById.get(ph.id) as number;
    const ji = u.indexById.get(pj.id) as number;
    for (const [t, g, label] of [[hi, ji, "mystery Hardaway, guess Richardson"], [ji, hi, "mystery Richardson, guess Hardaway"]] as const) {
      for (const rank of [0, 200]) lines.push(`explain() (${label}, rank ${rank}): ${explain(u, t, g, 3, rank).map((r) => r.text).join(" | ") || "(none)"}`);
    }
    lines.push("What the data establishes: whether the ledger and table place them on the same team-season (above). What it cannot: roster moves not in the ledger, such as mid-season trades, since the ledger records one team per player-season.");
    sections.push({ title: "Tester flag (a): Anfernee Hardaway and Jason Richardson", lines });
    const shared = hard.rows.some((r) => jr.rows.some((x) => x[2] === r[2] && x[3] === r[3]));
    findings.push(finding({ id: "T.hardaway-richardson", check: 8, severity: "low", kind: "review", title: shared ? "Hardaway and Richardson share a ledger team-season" : "Hardaway and Richardson: no shared team-season in the ledger or table; guess feedback lists shared franchises from different years", count: 2, players: ["Anfernee Hardaway", "Jason Richardson"], evidence: lines.slice(0, 9), why: "The data supports 'never teammates' but not 'careers never overlapped' (their calendar spans overlap). The feedback line 'Both played for the Magic and Suns' carries no era qualifier here, so a tester can read it as contemporaries on those teams. Hardaway's ledger rows also stop at 2003-04 with holes in the late 1990s." }));
  } else sections.push({ title: "Tester flag (a)", lines: ["Could not locate both players in the ledger."] });

  const dirk = find(players, "Dirk Nowitzki");
  const nash = find(players, "Steve Nash");
  const ceb = find(players, "Cedric Ceballos");
  if (dirk && nash && ceb) {
    const dal = (p: LedgerPlayer): string => p.rows.filter((r) => r[3] === "DAL" && r[2] >= 1995 && r[2] <= 2001).sort((a, b) => a[2] - b[2]).map((r) => seasonLabel(r[2])).join(", ") || "none";
    const lines = [`Dirk Nowitzki, DAL seasons 1995-2001 in ledger: ${dal(dirk)} (all his rows: ${rowsText(dirk).split(", ").slice(0, 4).join(", ")} ...)`, `Steve Nash, DAL seasons 1995-2001 in ledger: ${dal(nash)} (all rows ${rowsText(nash)})`, `Cedric Ceballos, ledger rows: ${rowsText(ceb)} (DAL in 1995-2001: ${dal(ceb)})`];
    for (const [x, y, n] of [[dirk, nash, "Nowitzki + Nash"], [dirk, ceb, "Nowitzki + Ceballos"], [nash, ceb, "Nash + Ceballos"]] as const) lines.push(`${n}: ${pairLines(inp, u, x, y).join(" ; ")}`);
    const roster = (season: number): string => { const ids = inp.ledger.filter((r) => r[3] === "DAL" && r[2] === season).map((r) => r[1]); return `${seasonLabel(season)} DAL ledger roster (${ids.length}): ${ids.sort().join(", ")}`; };
    for (const s of [1997, 1998, 1999, 2000]) lines.push(roster(s));
    lines.push("What the data establishes: which of the three the ledger and table place on Dallas in each season. What it cannot: exact dates of arrival/departure within a season or mid-season trades, since the ledger has one team per player-season. Check the claim 'windows around 1997-2000' only against the lines above, not memory.");
    sections.push({ title: "Tester flag (b): Dirk Nowitzki, Steve Nash, Cedric Ceballos and the Mavericks, 1997-2000", lines });
  } else sections.push({ title: "Tester flag (b)", lines: ["Could not locate all three players in the ledger."] });

  const campbell = find(players, "Elden Campbell");
  const row = inp.editorial.find((e) => nameKey(e.names[0] as string) === "elden campbell");
  if (campbell && row) {
    const pc = inp.pack.players.find((p) => p.nbaId === String(campbell.id)) as Player;
    sections.push({ title: "Elden Campbell editorial All-Star = 1", lines: [
      `editorial row ${row.source}: debut ${row.debut}, C ${row.champs}, AS ${row.allStar}, HOF ${row.hof ? 1 : 0}, tier ${row.tier}`,
      `ledger: ${campbell.rows.length} seasons ${campbell.first}-${campbell.last}: ${rowsText(campbell)}`,
      `pack honors: known=${pc.honors.known}, AS ${pc.honors.allStar}, champs ${pc.honors.champs}, stature ${pc.stature}, tier ${pc.tier}, guessable ${pc.guessable}`,
      `Player-facing effect: if the Signature hint picks this fact it prints "Named an All-Star 1 time." (engine/hints.ts), also feeds the stature score.`,
      "What the data establishes: the editorial row asserts 1 selection and nothing in the repo contradicts or supports it (the ledger has no honors; the AS count is within his seasons played). What it cannot: whether he was ever selected. The README marks all honors as unverified, and my recollection that he was never an All-Star is historical, low-confidence and unverified here. Needs a human check against a primary source.",
    ] });
    findings.push(finding({ id: "T.campbell-allstar", check: 5, severity: "med", kind: "review", title: "Elden Campbell editorial All-Star count of 1 cannot be established from repo data", count: 1, players: ["Elden Campbell"], evidence: sections[sections.length - 1]?.lines.slice(0, 3) ?? [], why: "A false 'Named an All-Star 1 time' hint is a visible factual error for a retired player." }));
  }
  return { sections, findings };
}
