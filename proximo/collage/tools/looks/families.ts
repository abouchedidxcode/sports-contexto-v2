import { readFileSync } from "node:fs";

interface Sized { h: number; w: number }
interface Named { name: string; body?: Sized }

const SUFFIX = / (Jr\.|Sr\.|II|III|IV)$/;
const SOURCE = "pipeline/editorial/bbref-profiles.tsv";

/** The project's own source file by full name. A later line replaces an earlier one, as its header says. */
function listed(text: string): Map<string, Sized> {
  const found = new Map<string, Sized>();
  for (const line of text.split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const [name, , height, weight] = line.split("|");
    if (name && Number(height) > 0 && Number(weight) > 0) found.set(name, { h: Number(height), w: Number(weight) });
  }
  return found;
}

/**
 * In the pack, eight fathers and sons share one body, because their profiles were matched without "Jr." or "III". Each of them gets the
 * line of the source file that carries his full name. Without one the body is dropped here, and the open data by NBA id takes over.
 * Pairs with different bodies are left alone.
 */
export function untangle<T extends Named>(players: readonly T[], text = readFileSync(SOURCE, "utf8")): T[] {
  const source = listed(text);
  const families = new Map<string, T[]>();
  for (const player of players) {
    const family = player.name.replace(SUFFIX, "");
    families.set(family, [...(families.get(family) ?? []), player]);
  }
  const shared = new Set<T>();
  for (const members of families.values()) {
    const bodies = new Set(members.map((member) => member.body && `${member.body.h}/${member.body.w}`));
    if (members.length > 1 && bodies.size === 1 && !bodies.has(undefined)) members.forEach((member) => shared.add(member));
  }
  return players.map((player) => (shared.has(player) ? { ...player, body: source.get(player.name) } : player));
}
