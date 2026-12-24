import { fold, nameKey } from "../lib/text";
import { finding, head, type Finding, type Inputs } from "./types";

const baseName = (n: string): string => n.replace(/ \(\d{4}\)$/, "");
const VALID_RELATIONS = new Set(["father_son", "brothers", "cousins", "other"]);

export function checkFamily(inp: Inputs): Finding[] {
  const out: Finding[] = [];
  const legacyIds = new Set(inp.legacy.map((a) => a.legacyId));
  const legacyToPack = new Map(inp.pack.players.flatMap((p, i) => p.legacyIds.map((l) => [l, i] as const)));
  const badEnds: string[] = [];
  const notInPack: string[] = [];
  const rel = new Map<string, Set<string>>();
  for (const [a, b, r] of inp.family) {
    if (!legacyIds.has(a) || !legacyIds.has(b) || a === b) badEnds.push(`${a} | ${b} (${r})`);
    else if (!legacyToPack.has(a) || !legacyToPack.has(b)) notInPack.push(`${a} | ${b}`);
    const k = a < b ? `${a}|${b}` : `${b}|${a}`;
    rel.set(k, (rel.get(k) ?? new Set()).add(r));
  }
  if (badEnds.length) out.push(finding({ id: "6.family-endpoints", check: 6, severity: "high", kind: "structural", title: "Raw family edges with an invalid endpoint", count: badEnds.length, players: [], evidence: head(badEnds, 10), why: "The build silently drops them; the relative link never appears." }));
  if (notInPack.length) out.push(finding({ id: "6.family-not-in-pack", check: 6, severity: "low", kind: "review", title: "Raw family edges where one relative is not in the pack (skipped by the build)", count: notInPack.length, players: [], evidence: head(notInPack, 10), why: "Expected when a relative never reached the ledger window; the family link simply never appears." }));
  const conflicts = [...rel].filter(([, s]) => s.size > 1).map(([k, s]) => `${k}: ${[...s].join(" vs ")}`);
  if (conflicts.length) out.push(finding({ id: "6.family-conflict", check: 6, severity: "med", kind: "review", title: "The same pair carries conflicting relations", count: conflicts.length, players: [], evidence: head(conflicts, 10), why: "Wrong relation word in link text ('his brother' vs 'his father')." }));

  const asym: string[] = [];
  const seen = new Set<string>();
  const wrongOrder: string[] = [];
  for (const [a, b, r] of inp.pack.family) {
    const pa = inp.pack.players[a];
    const pb = inp.pack.players[b];
    if (!pa || !pb || a === b) { asym.push(`bad index ${a},${b}`); continue; }
    const k = `${a}|${b}`;
    if (seen.has(k)) asym.push(`duplicate edge ${pa.name} / ${pb.name}`);
    seen.add(k);
    if (!VALID_RELATIONS.has(r)) asym.push(`${pa.name} / ${pb.name}: relation "${r}"`);
    if (r === "father_son" && pa.debut === pb.debut) wrongOrder.push(`${pa.name} / ${pb.name}: same debut ${pa.debut}, the link text cannot tell father from son`);
  }
  out.push(finding({ id: "6.family-pack", check: 6, severity: asym.length ? "high" : "low", kind: asym.length ? "structural" : "review", title: `Pack family edges: ${inp.pack.family.length} stored once per pair (the Universe mirrors each both ways, so symmetry holds by construction)`, count: asym.length, players: [], evidence: asym.length ? head(asym, 10) : ["indices valid, no duplicates, relations valid"], why: "A bad index or duplicate would break 'his son/his father' wording." }));
  if (wrongOrder.length) out.push(finding({ id: "6.father-son-order", check: 6, severity: "med", kind: "review", title: "father_son edges where debut order cannot assign roles", count: wrongOrder.length, players: [], evidence: head(wrongOrder, 10), why: "Link text calls the answer 'his son' or 'his father' from debut order." }));

  const resolve = (ref: string): number | null => {
    const [nm, deb] = ref.split("@") as [string, string | undefined];
    const hits = inp.pack.players.filter((p) => nameKey(baseName(p.name)) === nameKey(nm) && (!deb || p.debut === Number(deb)));
    return hits.length === 1 ? inp.pack.players.indexOf(hits[0] as (typeof hits)[number]) : null;
  };
  const unresolved: string[] = [];
  for (const line of inp.familyTsv) {
    const [ra, rb, r] = line.split("|") as [string, string, string];
    if (resolve(ra) === null || resolve(rb) === null) unresolved.push(`${ra} | ${rb} (${r})`);
    if (!VALID_RELATIONS.has(r)) unresolved.push(`${ra} | ${rb}: relation "${r}"`);
  }
  if (unresolved.length) out.push(finding({ id: "6.family-tsv-unresolved", check: 6, severity: "med", kind: "review", title: "family.tsv rows that do not resolve to exactly one pack player (skipped by the build)", count: unresolved.length, players: [], evidence: head(unresolved, 12), why: "Intended relative links silently never appear." }));
  return out;
}

export function checkAliases(inp: Inputs): Finding[] {
  const out: Finding[] = [];
  const players = inp.pack.players;
  const byName = new Map<string, number[]>();
  players.forEach((p, i) => byName.set(nameKey(baseName(p.name)), [...(byName.get(nameKey(baseName(p.name))) ?? []), i]));
  const nickLines: string[] = [];
  const ambiguous: string[] = [];
  for (const line of inp.nicknameTsv) {
    const [name] = line.split("|") as [string];
    const hits = byName.get(nameKey(name)) ?? [];
    if (hits.length === 0) nickLines.push(`${name}: no pack player`);
    else if (hits.length > 1) ambiguous.push(`${name}: ${hits.length} pack players (${hits.map((h) => players[h]?.name).join("; ")}) all receive these nicknames`);
  }
  const unresolved = nickLines;
  if (unresolved.length) out.push(finding({ id: "6.nickname-unresolved", check: 6, severity: "med", kind: "review", title: "nicknames.tsv rows that match no pack player", count: unresolved.length, players: [], evidence: head(unresolved, 12), why: "Typing that nickname finds nobody." }));
  if (ambiguous.length) out.push(finding({ id: "6.nickname-namesake", check: 6, severity: "med", kind: "review", title: "nicknames.tsv rows applied to several same-name players (the build matches on a suffix-stripped name)", count: ambiguous.length, players: [], evidence: head(ambiguous, 12), why: "A nickname such as 'Dr. J' resolving to two players makes autocomplete ambiguous." }));
  const owners = new Map<string, Set<number>>();
  players.forEach((p, i) => { for (const a of p.aliases) { const k = nameKey(a); owners.set(k, (owners.get(k) ?? new Set()).add(i)); } });
  const shared = [...owners].filter(([, s]) => s.size > 1).map(([k, s]) => `"${k}": ${[...s].map((i) => players[i]?.name).join("; ")}`);
  const guessableCollide = [...owners].flatMap(([k, s]) => (byName.get(k) ?? []).filter((i) => !s.has(i)).map((i) => `alias "${k}" of ${[...s].map((x) => players[x]?.name).join("; ")} equals the name of ${players[i]?.name}`));
  if (shared.length) out.push(finding({ id: "6.alias-shared", check: 6, severity: "med", kind: "review", title: "One alias resolves to several players (typing it lists both)", count: shared.length, players: [], evidence: head(shared, 12), why: "Typing the alias cannot pick one player." }));
  if (guessableCollide.length) out.push(finding({ id: "6.alias-name-collision", check: 6, severity: "high", kind: "review", title: "An alias equals another player's full name", count: guessableCollide.length, players: [], evidence: head(guessableCollide, 12), why: "Guessing that name could resolve to the wrong player." }));
  const pubNames = new Map<string, number[]>();
  players.forEach((p, i) => { if (p.guessable) pubNames.set(fold(p.name), [...(pubNames.get(fold(p.name)) ?? []), i]); });
  const dupPub = [...pubNames].filter(([, v]) => v.length > 1).map(([k, v]) => `${k}: ${v.map((i) => players[i]?.id).join(", ")}`);
  if (dupPub.length) out.push(finding({ id: "6.duplicate-guessable-names", check: 6, severity: "high", kind: "structural", title: "Two guessable players share the same normalized display name", count: dupPub.length, players: [], evidence: head(dupPub, 12), why: "The search box could not tell them apart." }));
  const ids = new Map<string, number>();
  players.forEach((p) => ids.set(p.id, (ids.get(p.id) ?? 0) + 1));
  const dupIds = [...ids].filter(([, n]) => n > 1).map(([k]) => k);
  if (dupIds.length) out.push(finding({ id: "6.duplicate-ids", check: 6, severity: "high", kind: "structural", title: "Duplicate pack player ids", count: dupIds.length, players: dupIds, evidence: head(dupIds, 10), why: "Ids are the answer keys." }));
  return out;
}
