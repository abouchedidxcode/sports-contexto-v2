import fs from "node:fs";
import path from "node:path";
import { nameKey } from "../lib/text";
import { playerUrl } from "./bbref";

/** Reads the pack, the verified-current-teams sidecars and the BBR id cache, and orders who to check next (docs/DATA_FRESHNESS.md, bot protocol step 3). */

export type RowStatus = "moved" | "same" | "none" | "mismatch-id";
export interface SidecarRow { name: string; team: string; status: string; source: string; accessed: string }
export interface PackPlayer {
  id?: string; name: string; active: boolean; debut: number; tier: number; stature: number; pop: number | null;
  stints: Array<[number, string]>;
}
export interface IdRow { name: string; id: string; verifiedOn: string }
export interface Candidate {
  player: PackPlayer; key: string; ledgerTeam: string; group: "flagged" | "never-checked" | "oldest";
  lastRow: SidecarRow | null; currentTeam: string | null; accessed: string | null; cachedId: string | null;
}

export const SIDECAR_RE = /^verified-current-teams(?:\.batch(\d+))?\.tsv$/;

export function editorialDir(root: string): string { return path.join(root, "pipeline/editorial"); }

function parseLines(file: string): string[][] {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").filter((l) => l.trim() !== "" && !l.startsWith("#")).map((l) => l.split("|").map((c) => c.trim()));
}

/** Rows in the same load order as pipeline/build.ts (sorted file names, then line order): later rows override earlier ones. */
export function loadSidecarRows(root: string): SidecarRow[] {
  const dir = editorialDir(root);
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => SIDECAR_RE.test(f)).sort() : [];
  return files.flatMap((file) => parseLines(path.join(dir, file)).map((c) => ({ name: c[0] ?? "", team: c[1] ?? "", status: c[2] ?? "", source: c[3] ?? "", accessed: c[4] ?? "" })));
}

export function nextBatchPath(root: string): string {
  const dir = editorialDir(root);
  const numbers = fs.readdirSync(dir).map((f) => SIDECAR_RE.exec(f)).filter((m): m is RegExpExecArray => m !== null).map((m) => (m[1] ? Number(m[1]) : 1));
  return path.join(dir, `verified-current-teams.batch${Math.max(1, ...numbers) + 1}.tsv`);
}

export function idsPath(root: string): string { return path.join(editorialDir(root), "bbref-ids.tsv"); }

export function loadIds(root: string): Map<string, IdRow> {
  const map = new Map<string, IdRow>();
  for (const c of parseLines(idsPath(root))) if (c[0] && c[1]) map.set(nameKey(c[0]), { name: c[0], id: c[1], verifiedOn: c[2] ?? "" });
  return map;
}

/** Evidence files from the 2026-10-17 top-player check: name, BBR id and access date. */
export function loadEvidence(root: string): Map<string, IdRow> {
  const dir = path.join(root, "docs/data/verification-evidence");
  const map = new Map<string, IdRow>();
  if (!fs.existsSync(dir)) return map;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    const data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as { name?: string; id?: string; accessed?: string };
    if (data.name && data.id) map.set(nameKey(data.name), { name: data.name, id: data.id, verifiedOn: data.accessed ?? "" });
  }
  return map;
}

export function loadPackPlayers(root: string): PackPlayer[] {
  const pack = JSON.parse(fs.readFileSync(path.join(root, "data/pack/pack.json"), "utf8")) as { players: PackPlayer[] };
  return pack.players;
}

export const ledgerTeamOf = (player: PackPlayer): string => player.stints[player.stints.length - 1]?.[1] ?? "";

/** Id embedded in a sidecar source URL, e.g. /players/g/georgpa01.html. */
export const idFromSource = (source: string): string | null => /\/players\/[a-z]\/([a-z]+\d{2})\.html/.exec(source)?.[1] ?? null;

export function buildCandidates(root: string): Candidate[] {
  const rows = loadSidecarRows(root);
  const lastByName = new Map<string, SidecarRow>();
  const ctByName = new Map<string, string>();
  for (const row of rows) {
    lastByName.set(nameKey(row.name), row);
    if (row.status === "moved") ctByName.set(nameKey(row.name), row.team);
  }
  const evidence = loadEvidence(root);
  const ids = loadIds(root);
  return loadPackPlayers(root).filter((p) => p.active).map((player) => {
    const key = nameKey(player.name);
    const lastRow = lastByName.get(key) ?? null;
    const accessed = lastRow?.accessed || evidence.get(key)?.verifiedOn || null;
    const flagged = lastRow !== null && (lastRow.status === "none" || lastRow.status === "mismatch-id");
    const checked = lastRow !== null || evidence.has(key);
    return {
      player, key, ledgerTeam: ledgerTeamOf(player), lastRow, currentTeam: ctByName.get(key) ?? null, accessed,
      group: flagged ? "flagged" : checked ? "oldest" : "never-checked",
      cachedId: ids.get(key)?.id ?? null,
    } satisfies Candidate;
  });
}

/** Active players who can be an answer but have no confirmed team in current-teams.json, so the results screen cannot name them. */
export function unconfirmedAnswers(root: string, candidates: Candidate[]): Candidate[] {
  const read = <T>(file: string): T => JSON.parse(fs.readFileSync(path.join(root, "data/pack", file), "utf8")) as T;
  const answers = new Set(read<{ bands: string[][] }>("gauntlet-bands.json").bands.flat());
  const confirmed = read<Record<string, string>>("current-teams.json");
  return candidates.filter(({ player }) => player.id !== undefined && answers.has(player.id) && !confirmed[player.id]);
}

const byDate = (a: Candidate, b: Candidate): number => (a.accessed ?? "").localeCompare(b.accessed ?? "") || a.player.name.localeCompare(b.player.name);
const byImportance = (a: Candidate, b: Candidate): number =>
  b.player.tier - a.player.tier || b.player.stature - a.player.stature || (b.player.pop ?? 0) - (a.player.pop ?? 0) || a.player.name.localeCompare(b.player.name);

/** none and mismatch-id first, then active players never checked (tier, stature, popularity), then the oldest accessed dates. */
export function selectOrder(candidates: Candidate[]): Candidate[] {
  const of = (group: Candidate["group"]): Candidate[] => candidates.filter((c) => c.group === group);
  return [...of("flagged").sort(byDate), ...of("never-checked").sort(byImportance), ...of("oldest").sort(byDate)];
}

export function knownUrl(candidate: Pick<Candidate, "cachedId" | "lastRow">): string | null {
  const id = candidate.cachedId ?? (candidate.lastRow ? idFromSource(candidate.lastRow.source) : null);
  return id ? playerUrl(id) : null;
}
