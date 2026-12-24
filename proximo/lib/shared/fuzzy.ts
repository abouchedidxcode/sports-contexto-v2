/**
 * Typo tolerance for player search. A misspelled name must never be the reason a guess fails, so every query token may be
 * a few keystrokes off: a dropped, doubled, wrong or swapped letter ("antetokoumpo", "lebrno", "shaquile").
 */

/** Edits a token of this length may carry: short tokens must be exact (too many false friends), long names allow two. */
export const allowedEdits = (length: number): number => (length >= 7 ? 2 : length >= 4 ? 1 : 0);

/** Optimal-string-alignment distance (Levenshtein plus adjacent swaps), abandoned early once it exceeds `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  if (a === b) return 0;
  let prev2: number[] = [];
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min((prev[j] as number) + 1, (row[j - 1] as number) + 1, (prev[j - 1] as number) + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, (prev2[j - 2] as number) + 1);
      row.push(value);
      rowMin = Math.min(rowMin, value);
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length] as number;
}

/**
 * How many edits separate a typed token from the start of a name word, so a half-typed misspelling still finds its player
 * ("antetokou" reaches "antetokounmpo"). Returns null when the token is beyond its allowance.
 */
export function prefixEdits(token: string, word: string): number | null {
  const max = allowedEdits(token.length);
  if (word.startsWith(token)) return 0;
  // People rarely miss the first letter; requiring it keeps corrections relevant and the search fast on phones.
  if (max === 0 || token[0] !== word[0]) return null;
  let best = max + 1;
  for (let len = Math.max(1, token.length - max); len <= Math.min(word.length, token.length + max); len++) {
    best = Math.min(best, editDistance(token, word.slice(0, len), max));
    if (best === 0) break;
  }
  return best <= max ? best : null;
}
