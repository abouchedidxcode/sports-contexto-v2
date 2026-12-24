import fs from "node:fs";
import path from "node:path";

export interface RoadmapItem { title: string; note: string; tag: string }
export interface RoadmapColumn { name: string; items: RoadmapItem[] }

const isText = (value: unknown): value is string => typeof value === "string";

/** Validates the committed roadmap file shape; anything malformed is dropped rather than crashing the page. */
export function parseRoadmap(raw: unknown): RoadmapColumn[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((column: unknown): RoadmapColumn[] => {
    if (typeof column !== "object" || column === null) return [];
    const { name, items } = column as { name?: unknown; items?: unknown };
    if (!isText(name) || !Array.isArray(items)) return [];
    const valid = items.flatMap((item: unknown): RoadmapItem[] => {
      if (typeof item !== "object" || item === null) return [];
      const { title, note, tag } = item as Record<string, unknown>;
      return isText(title) ? [{ title, note: isText(note) ? note : "", tag: isText(tag) ? tag : "" }] : [];
    });
    return [{ name, items: valid }];
  });
}

export function loadRoadmap(root: string = process.cwd()): RoadmapColumn[] {
  try {
    return parseRoadmap(JSON.parse(fs.readFileSync(path.join(root, "data/admin/roadmap.json"), "utf8")));
  } catch {
    return [];
  }
}
