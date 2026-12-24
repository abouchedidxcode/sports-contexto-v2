export interface Fit { lines: string[]; size: number }
export interface Room {
  /** Width of the column. */
  wide: number;
  /** Largest type for one line, and for each of two. */
  one: number;
  two: number;
}

/** Every way to set a name in one or two lines. It breaks at a space or after a hyphen, and no letter is lost. */
export function waysToSet(text: string): string[][] {
  const ways = [[text]];
  for (let i = 1; i < text.length; i++) if (/[\s-]/.test(text.charAt(i - 1))) ways.push([text.slice(0, i), text.slice(i)]);
  return ways;
}

/** The largest type a name can have in this room. One line wins when two would hardly be bigger. */
export function fitLines(text: string, widthAt100: (line: string) => number, { wide, one, two }: Room): Fit {
  const sizeOf = (lines: readonly string[], most: number): number => Math.min(most, (wide / Math.max(1, ...lines.map((line) => widthAt100(line.trim())))) * 100);
  let best: Fit | null = null;
  for (const lines of waysToSet(text)) {
    const size = sizeOf(lines, lines.length === 1 ? one : two);
    if (!best || size > best.size * (best.lines.length === 1 ? 1.16 : 1.001)) best = { lines, size };
  }
  return best ?? { lines: [text], size: one };
}
