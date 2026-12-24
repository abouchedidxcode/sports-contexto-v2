import sharp from "sharp";

/** Line charts as pictures: one panel under the other, each with its own single scale, all on the same time line. */
export interface Series { name: string; points: readonly (readonly [seconds: number, value: number])[] }
export interface Panel { title: string; unit: string; series: readonly Series[]; limit?: { name: string; value: number } }
export interface ChartOptions { title: string; foot: string; panels: readonly Panel[]; /** Thin upright lines with a word at the top, such as the start of a round. */ marks?: readonly { at: number; label: string }[]; xName?: string; perX?: number }

const SURFACE = "#191919";
const INK = "#efefef";
const QUIET = "#9c9c9c";
const GRID = "#2e2e2e";
/** Validated together on this surface, always given out in this order. */
const COLOURS = ["#338ced", "#e76624", "#00a888"] as const;
const FONT = "font-family=\"Helvetica, Arial, sans-serif\"";
const SIZE = { width: 1280, left: 74, right: 190, head: 58, panel: 300, gap: 62, foot: 58 } as const;

const escaped = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const written = (value: number): string => (Math.abs(value) >= 100 ? String(Math.round(value)) : Number(value.toFixed(1)).toString());

/** Round numbers for the scale, from zero. */
function ticks(highest: number): number[] {
  const rough = highest / 4;
  const size = 10 ** Math.floor(Math.log10(Math.max(rough, 1e-6)));
  const step = [1, 2, 2.5, 5, 10].map((times) => times * size).find((value) => value >= rough) ?? 10 * size;
  return Array.from({ length: Math.ceil(highest / step) + 1 }, (_, index) => index * step);
}

export async function lineChart(out: string, { title, foot, panels, marks = [], xName = "minutes", perX = 60 }: ChartOptions): Promise<void> {
  const width = SIZE.width - SIZE.left - SIZE.right;
  const height = SIZE.head + panels.length * (SIZE.panel + SIZE.gap) + SIZE.foot;
  const last = Math.max(1, ...panels.flatMap((panel) => panel.series.flatMap((series) => series.points.map(([at]) => at))));
  const x = (at: number): number => SIZE.left + (at / last) * width;
  const text = (at: number, down: number, words: string, size: number, colour: string, anchor = "start", weight = "normal"): string => `<text x="${at.toFixed(1)}" y="${down.toFixed(1)}" ${FONT} font-size="${size}" font-weight="${weight}" fill="${colour}" text-anchor="${anchor}">${escaped(words)}</text>`;
  const parts: string[] = [`<rect width="${SIZE.width}" height="${height}" fill="${SURFACE}"/>`, text(24, 34, title, 20, INK, "start", "bold")];
  panels.forEach((panel, row) => {
    const top = SIZE.head + row * (SIZE.panel + SIZE.gap) + 34;
    const bottom = top + SIZE.panel - 34;
    const highest = Math.max(1e-6, panel.limit?.value ?? 0, ...panel.series.flatMap((series) => series.points.map(([, value]) => value))) * 1.04;
    const scale = ticks(highest);
    const most = scale[scale.length - 1] as number;
    const y = (value: number): number => bottom - (value / most) * (bottom - top);
    parts.push(text(24, top - 24, panel.title, 15, INK, "start", "bold"));
    for (const value of scale) parts.push(`<line x1="${SIZE.left}" x2="${SIZE.left + width}" y1="${y(value).toFixed(1)}" y2="${y(value).toFixed(1)}" stroke="${GRID}" stroke-width="1"/>`, text(SIZE.left - 10, y(value) + 4, `${written(value)}`, 12, QUIET, "end"));
    parts.push(text(SIZE.left - 10, top - 10, panel.unit, 12, QUIET, "end"));
    for (const mark of marks) parts.push(`<line x1="${x(mark.at).toFixed(1)}" x2="${x(mark.at).toFixed(1)}" y1="${top}" y2="${bottom}" stroke="${GRID}" stroke-width="1"/>`, ...(row === 0 ? [text(x(mark.at) + 4, top + 12, mark.label, 11, QUIET)] : []));
    if (panel.limit) {
      const line = y(panel.limit.value);
      parts.push(`<line x1="${SIZE.left}" x2="${SIZE.left + width}" y1="${line.toFixed(1)}" y2="${line.toFixed(1)}" stroke="${QUIET}" stroke-width="1.5" stroke-dasharray="6 4"/>`, text(SIZE.left + width + 10, line + 4, `${panel.limit.name} ${written(panel.limit.value)}`, 12, QUIET));
    }
    const ends: number[] = panel.limit ? [y(panel.limit.value) + 4] : [];
    panel.series.forEach((series, index) => {
      const colour = COLOURS[index % COLOURS.length] as string;
      const end = series.points[series.points.length - 1];
      if (!end) return;
      parts.push(`<polyline points="${series.points.map(([at, value]) => `${x(at).toFixed(1)},${y(value).toFixed(1)}`).join(" ")}" fill="none" stroke="${colour}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`);
      let down = y(end[1]) + 4;
      while (ends.some((other) => Math.abs(other - down) < 16)) down += 16;
      ends.push(down);
      parts.push(`<circle cx="${x(end[0]).toFixed(1)}" cy="${y(end[1]).toFixed(1)}" r="4" fill="${colour}" stroke="${SURFACE}" stroke-width="2"/>`, `<circle cx="${SIZE.left + width + 15}" cy="${down - 4}" r="4" fill="${colour}"/>`, text(SIZE.left + width + 24, down, `${series.name} ${written(end[1])}`, 12, INK));
    });
    if (row === panels.length - 1) {
      const steps = ticks(last / perX).filter((value) => value * perX <= last * 1.001);
      for (const value of steps) parts.push(text(x(value * perX), bottom + 20, written(value), 12, QUIET, "middle"));
      parts.push(text(SIZE.left + width, bottom + 38, xName, 12, QUIET, "end"));
    }
  });
  parts.push(text(24, height - 16, foot, 12, QUIET));
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE.width}" height="${height}">${parts.join("")}</svg>`), { density: 144 }).png().toFile(out);
}
