import fs from "node:fs";
import path from "node:path";
import type { Pack } from "./types";
import { Universe } from "./similarity";

let cached: Universe | null = null;

/** Server/script-side loader. Reads data/pack/pack.json produced by `npm run data:build`. */
export function loadUniverse(root: string = process.cwd()): Universe {
  if (cached) return cached;
  const raw = fs.readFileSync(path.join(root, "data/pack/pack.json"), "utf8");
  cached = new Universe(JSON.parse(raw) as Pack);
  return cached;
}
