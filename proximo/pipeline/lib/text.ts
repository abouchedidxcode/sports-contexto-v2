const SUFFIX = /\b(jr|sr|ii|iii|iv|v)\b\.?/g;

/** ASCII-fold, lowercase, drop punctuation. "Dončić" -> "doncic". */
export function fold(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ø/gi, "o")
    .replace(/đ/gi, "d")
    .replace(/ł/gi, "l")
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Matching key that ignores generational suffixes and punctuation. */
export function nameKey(input: string): string {
  return fold(input).replace(SUFFIX, "").replace(/\s+/g, " ").trim();
}

export function slugify(input: string): string {
  return fold(input).replace(/\s+/g, "-").replace(/-+/g, "-");
}

export function seasonLabel(startYear: number): string {
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}
