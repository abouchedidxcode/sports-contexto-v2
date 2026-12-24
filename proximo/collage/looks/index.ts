import type { Cut, Gear, Look, Style } from "../contract/figure";
import type { PickView } from "../contract/views";

export interface Looks {
  of(pick: PickView): Look;
}

export const styles: readonly Style[] = ["handler", "shooter", "slasher", "flyer", "stopper", "post", "tower"];
export const sources = ["profile", "open", "typical"] as const;

export function cutFor(year: number): Cut {
  if (year <= 1965) return "belted";
  if (year <= 1989) return "short";
  if (year <= 1999) return "loose";
  return year <= 2012 ? "baggy" : "slim";
}

function accessories(id: string, year: number): Gear[] {
  let hash = 2166136261;
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const gear: Gear[] = [];
  if (year >= 1970 && year < 1980) gear.push("longSocks");
  if (year >= 1970 && year < 2000 && (hash & 3) === 0) gear.push("wristbands");
  if (year >= 2001 && (hash & 7) === 0) gear.push("armSleeve");
  if (year >= 2013 && (hash & 24) === 0) gear.push("legSleeves");
  return gear;
}

// Rounded profile means for each position. PickView contains no season.
const defaults = { G: [192, 88, "handler"], F: [204, 103, "flyer"], C: [213, 113, "tower"] } as const;

function fallback({ id, group }: PickView): Look {
  const [height, weight, style] = defaults[group] ?? defaults.F;
  return { id, height, weight, style, hand: "R", source: "typical", cut: "slim", gear: [] };
}

function decode(row: unknown): Look | undefined {
  if (!Array.isArray(row)) return;
  const [id, h, w, origin, year, pose, left] = row as unknown[];
  if (typeof id !== "string" || typeof h !== "number" || typeof w !== "number" ||
      typeof origin !== "number" || typeof pose !== "number" || typeof year !== "number" ||
      !Number.isInteger(year) || year < 1946 || year > 2100 || (left !== undefined && left !== 1)) return;
  const source = sources[origin];
  const style = styles[pose];
  if (!source || !style) return;
  const height = source === "profile" ? h * 2.54 : h / 10;
  const weight = source === "profile" ? w * 0.45359237 : w / 10;
  if (!(height >= 160 && height <= 235 && weight >= 60 && weight <= 160)) return;
  return { id, height, weight, source, hand: left ? "L" : "R", cut: cutFor(year), style, gear: accessories(id, year) };
}

export function readLooks(rows: unknown): Looks {
  const table = new Map<string, Look>();
  if (Array.isArray(rows)) {
    for (const row of rows) {
      const look = decode(row);
      if (look) table.set(look.id, look);
    }
  }
  return { of: (pick: PickView): Look => table.get(pick.id) ?? fallback(pick) };
}

async function fetchLooks(): Promise<Looks> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch("/collage/looks.json", { signal: controller.signal });
    return readLooks(response.ok ? await response.json() : null);
  } catch {
    return readLooks(null);
  } finally {
    clearTimeout(timeout);
  }
}

let pending: Promise<Looks> | undefined;
export function loadLooks(): Promise<Looks> {
  return pending ??= fetchLooks();
}
