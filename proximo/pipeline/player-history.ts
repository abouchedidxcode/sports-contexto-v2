import type { Player } from "../engine/types";

/** [legacy id a, legacy id b, season start years, games together, playoff games together, franchise ids] */
export type RawPair = [string, string, number[], number, number, string[]];
export type Stint = [season: number, franchise: string];

/** A team outside the ledger needs this many teammates vouching for it, so one mislinked name cannot invent a stint. */
export const MIN_WITNESSES = 5;

/**
 * Teams each player shared a court with someone for, by season, with the number of teammates who confirm it.
 * Only unambiguous pairs count: one franchise or one season.
 */
export function witnessedStints(pairs: readonly RawPair[]): Map<string, Map<string, number>> {
  const seen = new Map<string, Map<string, number>>();
  for (const [a, b, seasons, , , franchises] of pairs) {
    if (franchises.length !== 1 && seasons.length !== 1) continue;
    for (const id of [a, b]) {
      const counts = seen.get(id) ?? new Map<string, number>();
      for (const season of seasons) for (const franchise of franchises) counts.set(`${season}|${franchise}`, (counts.get(`${season}|${franchise}`) ?? 0) + 1);
      seen.set(id, counts);
    }
  }
  return seen;
}

/**
 * The roster ledger keeps one team per season, so it loses a team whenever a player moved mid-season. The teammate table is
 * built from games played and still has both. This merges them: every witnessed team is added, and a ledger team is dropped
 * only when that season is witnessed somewhere else and nobody confirms the ledger's team.
 */
export function fullHistory(player: Player, witnessed: ReadonlyMap<string, number>): Stint[] {
  const confirmed = [...witnessed].filter(([, count]) => count >= MIN_WITNESSES).map(([key]) => key);
  const confirmedSeasons = new Set(confirmed.map((key) => Number(key.split("|")[0])));
  const ledger = player.stints.filter(([season, franchise]) => witnessed.has(`${season}|${franchise}`) || !confirmedSeasons.has(season));
  const keys = new Set([...ledger.map(([season, franchise]) => `${season}|${franchise}`), ...confirmed]);
  const bySeason = new Map<number, string[]>();
  for (const key of keys) {
    const [season, franchise] = key.split("|") as [string, string];
    bySeason.set(Number(season), [...(bySeason.get(Number(season)) ?? []), franchise]);
  }
  const ledgerTeam = new Map(player.stints);
  const seasons = [...bySeason.keys()].sort((a, b) => a - b);
  let previous = "";
  return seasons.flatMap((season) => {
    // Within a season: last season's team first, the team the ledger lists (where he finished) last.
    const place = (franchise: string): number => (franchise === previous ? 0 : franchise === ledgerTeam.get(season) ? 2 : 1);
    const teams = (bySeason.get(season) ?? []).sort((a, b) => place(a) - place(b) || a.localeCompare(b));
    previous = teams[teams.length - 1] ?? previous;
    return teams.map((franchise): Stint => [season, franchise]);
  });
}
