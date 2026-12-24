import { FRANCHISE_NAMES } from "../../engine/franchises";

/** The parts of a pack player this file needs. */
export interface TeamPlayer { id: string; name: string; active: boolean }

/** One line of a verified-current-teams*.tsv file: name, team, status, source, accessed (YYYY-MM-DD). */
export type TeamRow = readonly string[];

/**
 * Current team (franchise id) by player id, for active players whose latest Basketball-Reference check named one. A player
 * who was never checked, has no team, or could not be matched is left out, so the results screen never guesses a team.
 * The newest check wins; on the same date the later row wins. Display only: it never feeds links, ranking or chains.
 */
export function currentTeams(players: readonly TeamPlayer[], rows: readonly TeamRow[], keyOf: (name: string) => string): Record<string, string> {
  const latest = new Map<string, TeamRow>();
  for (const row of rows) {
    const key = keyOf(row[0] ?? "");
    const seen = latest.get(key);
    if (!seen || (row[4] ?? "") >= (seen[4] ?? "")) latest.set(key, row);
  }
  const named = new Map<string, number>();
  for (const player of players) if (player.active) named.set(keyOf(player.name), (named.get(keyOf(player.name)) ?? 0) + 1);
  const out: Record<string, string> = {};
  for (const player of [...players].sort((a, b) => a.id.localeCompare(b.id))) {
    const row = player.active && named.get(keyOf(player.name)) === 1 ? latest.get(keyOf(player.name)) : undefined;
    const [, team, status] = row ?? [];
    if (team && (status === "same" || status === "moved") && FRANCHISE_NAMES[team]) out[player.id] = team;
  }
  return out;
}
