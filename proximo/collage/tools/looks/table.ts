import { readFileSync } from "node:fs";
import type { Style } from "../../contract/figure";
import type { PickView } from "../../contract/views";
import { cutFor, sources, styles } from "../../looks";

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
  return pack.players.filter(p => p.guessable).map(p => {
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

function styleFor(p: Roster, { height, weight }: Size): Style {
  const { pts = 0, ast = 0, reb = 0 } = p.avg ?? {};
  const point = p.positions.includes("PG");
  if (p.group === "C") return height >= 210 || weight >= 115 ? "tower" : "post";
  if (p.tags.includes("shooter")) return "shooter";
  if (p.tags.includes("dunker") && height >= 193) return "flyer";
  if (p.tags.includes("defender") && pts < 14) return "stopper";
  if (p.group === "G") {
    if (point && pts >= 23 && ast < 7 && p.year >= 2010) return "shooter";
    if (point || ast >= 7 || (!p.avg && height < 190)) return "handler";
    return height >= 198 && pts >= 17 ? "flyer" : "slasher";
  }
  if (p.positions.includes("PF") || reb >= 10.5 || weight >= 117) return "post";
  return height >= 198 ? "flyer" : "slasher";
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function build(players: Roster[], open = new Map<string, Size>(), left = new Set<string>()): string {
  const known = players.flatMap(p => {
    const size = profile(p) ?? open.get(p.id);
    return size ? [{ ...size, group: p.group, cut: cutFor(p.year) }] : [];
  });
  function typical(p: Roster): Size {
    const group = known.filter(k => k.group === p.group);
    const period = group.filter(k => k.cut === cutFor(p.year));
    const peers = period.length ? period : group;
    const height = average(peers.map(k => k.height));
    const similar = peers.filter(k => Math.abs(k.height - height) <= 2.54);
    const weight = average((similar.length ? similar : peers).map(k => k.weight));
    return { height, weight };
  }
  const rows = players.map(p => {
    const size = profile(p) ?? open.get(p.id) ?? typical(p);
    const source = p.body ? "profile" : open.has(p.id) ? "open" : "typical";
    const h = p.body?.h ?? Math.round(size.height * 10);
    const w = p.body?.w ?? Math.round(size.weight * 10);
    const style = styles.indexOf(styleFor(p, size));
    return [p.id, h, w, sources.indexOf(source), p.year, style, ...(left.has(p.id) ? [1] : [])];
  });
  return JSON.stringify(rows) + "\n";
}
