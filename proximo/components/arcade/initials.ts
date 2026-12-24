const SUFFIX = /^(jr|sr|ii|iii|iv|v)\.?$/i;

/** Jersey initials for a solved player: first and last name ("Tim Duncan" to "TD"), ignoring suffixes and bracketed years. */
export function initialsOf(name: string): string {
  const words = name.replace(/\([^)]*\)/g, " ").split(/\s+/).map((w) => w.replace(/[^A-Za-z]/g, "")).filter((w) => w.length > 0 && !SUFFIX.test(w));
  if (words.length === 0) return "?";
  const first = words[0] as string;
  const last = words[words.length - 1] as string;
  return (words.length === 1 ? first.slice(0, 2) : `${first[0]}${last[0]}`).toUpperCase();
}
