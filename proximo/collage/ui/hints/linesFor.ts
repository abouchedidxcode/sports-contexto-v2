/** Longest line of a narrow clipping, in letters. */
const NARROW = 17;
const STACKED = 10;

/**
 * How a position is set. Stacked, "Shooting guard" stands on two lines like a headline and "Small forward and power forward" on as few as fit.
 * Beside a phone's court one position takes one line and two positions take two.
 */
export function linesFor(position: string, stacked: boolean): string[] {
  const words = position.split(" ");
  if (stacked && words.length <= 2) return words;
  const most = stacked ? STACKED : NARROW;
  const lines: string[] = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && last.length + word.length < most) lines[lines.length - 1] = `${last} ${word}`; else lines.push(word);
  }
  return lines;
}
