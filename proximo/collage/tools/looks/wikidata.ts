import { readFileSync } from "node:fs";
import type { Player, Size } from "./table";

interface Binding { value: string }
interface Statement {
  id: Binding;
  p: Binding;
  h?: Binding;
  u?: Binding;
  w?: Binding;
  v?: Binding;
}

export interface Evidence {
  item: string;
  heights: number[];
  weights: number[];
}

const lengthUnits: Record<string, number> = { Q11573: 100, Q174728: 1, Q218593: 2.54, Q3710: 30.48 };
const massUnits: Record<string, number> = { Q11570: 1, Q100995: 0.45359237 };

function collect(values: number[], amount: Binding | undefined, unit: Binding | undefined, units: Record<string, number>): void {
  if (!amount) return;
  const key = unit?.value.split("/").pop() ?? "";
  const value = Number(amount.value) * (units[key] ?? NaN);
  if (!Number.isFinite(value)) throw new Error("Review quantity or unit: " + key);
  if (!values.includes(value)) values.push(value);
}

export function indexFacts(players: Player[], statements: Statement[]): Map<string, Evidence> {
  const ids = new Map<string, string>();
  for (const p of players) {
    if (!p.nbaId) continue;
    if (ids.has(p.nbaId)) throw new Error("Duplicate pack NBA ID: " + p.nbaId);
    ids.set(p.nbaId, p.id);
  }
  const facts = new Map<string, Evidence>();
  for (const row of statements) {
    const id = ids.get(row.id.value);
    if (!id) continue;
    const item = row.p.value.split("/").pop();
    if (!item || !/^Q\d+$/.test(item)) throw new Error("Missing Wikidata item for " + id);
    const record = facts.get(id) ?? { item, heights: [], weights: [] };
    if (record.item !== item) throw new Error("Ambiguous NBA ID: " + row.id.value);
    collect(record.heights, row.h, row.u, lengthUnits);
    collect(record.weights, row.w, row.v, massUnits);
    facts.set(id, record);
  }
  for (const { heights, weights } of facts.values()) {
    heights.sort((a, b) => a - b);
    weights.sort((a, b) => a - b);
  }
  return facts;
}

export function readFacts(players: Player[], file: string): Map<string, Evidence> {
  const data: { results: { bindings: Statement[] } } = JSON.parse(readFileSync(file, "utf8"));
  return indexFacts(players, data.results.bindings);
}

// Choose an actual best-rank statement, independent of query row order.
export function middle(values: number[]): number | undefined {
  return values[Math.floor((values.length - 1) / 2)];
}

export function selected(facts: Map<string, Evidence>): Map<string, Partial<Size>> {
  const sizes = new Map<string, Partial<Size>>();
  for (const [id, { item, heights, weights }] of facts) {
    const height = middle(heights);
    let weight = middle(weights);
    // See the review in REPORT.md for the conflicting statements and cross-checks.
    if (item === "Q72941595") weight = weights.at(-1);
    if (item === "Q24686369" && weights.length > 1) weight = undefined;
    if (height === undefined || height < 160 || height > 235) continue;
    if (weight !== undefined) {
      const ratio = weight / (height / 100) ** 2;
      if (weight < 60 || weight > 160 || ratio < 18.5 || ratio > 34) weight = undefined;
    }
    sizes.set(id, { height, weight });
  }
  return sizes;
}

export function leftShots(players: Player[]): Set<string> {
  const ids = new Set(players.map(p => p.id));
  const shots = new Set<string>();
  const text = readFileSync("collage/tools/looks/hands.tsv", "utf8");
  for (const line of text.trim().split("\n").slice(1)) {
    const [id, side, source] = line.split("\t");
    if (!id || !ids.has(id) || shots.has(id) || side !== "L" || !source?.startsWith("https://")) {
      throw new Error("Check shooting hand entry: " + line);
    }
    shots.add(id);
  }
  return shots;
}
