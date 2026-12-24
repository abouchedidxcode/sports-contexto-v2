export interface NameSegment { text: string; name: boolean }

const escapePattern = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Splits a sentence into runs of plain text and runs that are exactly one of the given player names, so the names can be set in bold.
 * Longer names match first; text with no name comes back as one plain segment, never altered.
 */
export function splitByNames(text: string, names: string[]): NameSegment[] {
  const unique = [...new Set(names.filter((name) => name.length > 0))].sort((a, b) => b.length - a.length);
  if (unique.length === 0) return [{ text, name: false }];
  const pattern = new RegExp(`(${unique.map(escapePattern).join("|")})`);
  return text.split(pattern).filter((part) => part.length > 0).map((part) => ({ text: part, name: unique.includes(part) }));
}
