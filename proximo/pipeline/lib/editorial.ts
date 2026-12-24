import fs from "node:fs";
import path from "node:path";
import { FRANCHISE_NAMES } from "../../engine/franchises";

export interface EditorialRow {
  names: string[];
  debut: number;
  last: number | null;
  country: string | null;
  college: string | null;
  positions: string[];
  champs: number;
  mvp: number;
  fmvp: number;
  dpoy: number;
  allStar: number;
  hof: boolean;
  tier: 0 | 1 | 2 | 3;
  tags: string[];
  extraStints: { franchise: string; from: number; to: number }[];
  source: string;
}

const num = (v: string | undefined, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) && v !== undefined && v !== "" ? n : fallback;
};

export function parseEditorial(dir: string): EditorialRow[] {
  const rows: EditorialRow[] = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.startsWith("players-") && f.endsWith(".tsv")).sort()) {
    const lines = fs.readFileSync(path.join(dir, file), "utf8").split("\n");
    lines.forEach((line, idx) => {
      if (!line.trim() || line.startsWith("#")) return;
      const c = line.split("|");
      while (c.length < 15) c.push("");
      const tier = num(c[12]);
      if (![0, 1, 2, 3].includes(tier)) throw new Error(`${file}:${idx + 1} bad tier`);
      rows.push({
        names: (c[0] ?? "").split("/").map((s) => s.trim()).filter(Boolean),
        debut: num(c[1]),
        last: c[2] ? num(c[2]) : null,
        country: c[3] || null,
        college: c[4] || null,
        positions: (c[5] ?? "").split("/").filter(Boolean),
        champs: num(c[6]),
        mvp: num(c[7]),
        fmvp: num(c[8]),
        dpoy: num(c[9]),
        allStar: num(c[10]),
        hof: c[11] === "1",
        tier: tier as 0 | 1 | 2 | 3,
        tags: (c[13] ?? "").split(",").map((s) => s.trim()).filter(Boolean),
        extraStints: (c[14] ?? "")
          .split(";")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => {
            const m = /^([A-Z-]+):(\d{4})-(\d{4})$/.exec(s);
            if (!m) throw new Error(`${file}:${idx + 1} bad stint "${s}"`);
            if (!(m[1] as string in FRANCHISE_NAMES)) throw new Error(`${file}:${idx + 1} unknown franchise "${m[1]}"`);
            return { franchise: m[1] as string, from: Number(m[2]), to: Number(m[3]) };
          }),
        source: `${file}:${idx + 1}`,
      });
    });
  }
  return rows;
}
