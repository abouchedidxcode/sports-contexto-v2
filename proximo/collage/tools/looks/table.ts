import { readFileSync } from "node:fs";
import type { Style } from "../../contract/figure";
import type { PickView } from "../../contract/views";
import { cutFor, sources, styles } from "../../looks";
import { untangle } from "./families";

export interface Player {
  id: string;
  name: string;
  group: PickView["group"];
  positions: string[];
  nbaId: string | null;
  guessable: boolean;
  body?: { h: number; w: number };
  avg?: { pts: number; reb: number; ast: number };
  stints: [number, string][];
  tags: string[];
}
interface Search {
  id: string;
  t: string;
  y: [number, number];
}
export interface Size { height: number; weight: number }
export type Roster = Player & { year: number };

export function roster(): Roster[] {
  const pack: { players: Player[] } = JSON.parse(readFileSync("data/pack/pack.json", "utf8"));
  const search: { items: Search[] } = JSON.parse(readFileSync("public/data/search-index.json", "utf8"));
  const byId = new Map(search.items.map(item => [item.id, item]));
  return untangle(pack.players.filter(p => p.guessable)).map(p => {
    const item = byId.get(p.id);
    if (!item) throw new Error("Missing from search index: " + p.id);
    const seasons = p.stints.filter(([, team]) => team === item.t).map(([start]) => start);
    const lo = seasons[Math.floor((seasons.length - 1) / 2)] ?? item.y[1];
    const hi = seasons[Math.floor(seasons.length / 2)] ?? item.y[1];
    return { ...p, year: Math.floor((lo + hi) / 2) };
  }).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function profile(p: Player): Size | undefined {
  if (p.body) return { height: p.body.h * 2.54, weight: p.body.w * 0.45359237 };
}

// Additional evidence of range where the pack has no shot chart.
// https://www.nba.com/news/history-3-point-contest (1986–2026).
const contestWinners = new Set([
  "larry-bird", "dale-ellis", "craig-hodges", "mark-price", "glen-rice", "tim-legler", "steve-kerr",
  "jeff-hornacek", "ray-allen", "peja-stojakovic", "voshon-lenard", "quentin-richardson", "dirk-nowitzki",
  "jason-kapono", "daequan-cook", "paul-pierce", "james-jones", "kevin-love", "kyrie-irving",
  "marco-belinelli", "stephen-curry", "klay-thompson", "eric-gordon", "devin-booker", "joe-harris",
  "buddy-hield", "karl-anthony-towns", "damian-lillard", "tyler-herro",
]);

function styleFor(p: Roster, { height, weight }: Size): Style {
  const { pts = 0, ast = 0, reb = 0 } = p.avg ?? {};
  if (p.tags.includes("shooter") || contestWinners.has(p.id)) return "shooter";
  if (p.group === "C") {
    if (height >= 210 || weight >= 115 || reb >= 12) return "tower";
    return p.tags.includes("defender") && pts < 14 ? "stopper" : "post";
  }
  if (p.tags.includes("dunker") && height >= 193) return "flyer";
  if (p.tags.includes("defender") && pts < 14) return "stopper";
  if (p.group === "G") {
    if (p.positions.includes("PG") || ast >= 7 || (!p.positions.length && height < 190)) return "handler";
    return height >= 198 && pts >= 17 ? "flyer" : "slasher";
  }
  if (height >= 208 && pts >= 20 && reb < 8) return "shooter";
  if (height >= 198 && pts >= 20 && ast >= 5 && reb < 10) return "flyer";
  if (p.positions.includes("PF") || reb >= 10.5 || weight >= 117 || height >= 208) return "post";
  return height >= 198 ? "flyer" : "slasher";
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function build(players: Roster[], open = new Map<string, Partial<Size>>(), left = new Set<string>()): string {
  const known = players.flatMap(p => {
    const size = profile(p) ?? open.get(p.id);
    return size?.height && size.weight ? [{ height: size.height, weight: size.weight, group: p.group, cut: cutFor(p.year) }] : [];
  });
  function typical(p: Roster, measured?: number): Size {
    const group = known.filter(k => k.group === p.group);
    const period = group.filter(k => k.cut === cutFor(p.year));
    const peers = period.length ? period : group;
    const height = measured ?? average(peers.map(k => k.height));
    const radius = Math.max(2.54, Math.min(...peers.map(k => Math.abs(k.height - height))));
    const similar = peers.filter(k => Math.abs(k.height - height) <= radius);
    const weight = average(similar.map(k => k.weight));
    return { height, weight };
  }
  const rows = players.map(p => {
    const entry = open.get(p.id);
    const measured = entry?.height && entry.weight ? { height: entry.height, weight: entry.weight } : undefined;
    const size = profile(p) ?? measured ?? typical(p, entry?.height);
    const source = p.body ? "profile" : measured ? "open" : "typical";
    const h = p.body?.h ?? Math.round(size.height * 10);
    const w = p.body?.w ?? Math.round(size.weight * 10);
    const style = styles.indexOf(styleFor(p, size));
    return [p.id, h, w, sources.indexOf(source), p.year, style, ...(left.has(p.id) ? [1] : [])];
  });
  return JSON.stringify(rows) + "\n";
}
