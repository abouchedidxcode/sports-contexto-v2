/**
 * Connected 7 carryover: how each mystery player connects to earlier players, and the starting clue shown before the
 * first guess of a round. Pure, shared by the server and the in-page preview. Nothing here names the player it describes.
 */
import { extraLinks } from "./chain";
import { linkPhrase, phraseLeaks, primaryLink, qualifierSet, satisfies, type LinkKind } from "./connections";
import { teamNameAt, teamNamesAcross } from "./franchises";
import { metaOf, ROUND_COUNT } from "./gauntlet";
import { buildHints } from "./hints";
import type { Universe } from "./similarity";
import type { Player } from "./types";
import type { AnswerCard, CarryDTO, LinkDTO } from "../lib/shared/types";

const idxOf = (u: Universe, id: string): number => u.indexById.get(id) as number;

/**
 * Indexes of every OTHER player in the chain (earlier and later than `round`). Hint text must never name any of them: an earlier
 * name would repeat the carryover link, and a later one would hand a future round's answer to a player who has not reached it yet.
 */
export const otherChainIndexes = (u: Universe, ids: string[], round: number): Set<number> => new Set(ids.filter((_, i) => i !== round - 1).map((id) => idxOf(u, id)));

/** Indexes of the players solved before `round` (1-based), used to keep hints from repeating a carryover link. */
export const earlierIndexes = (u: Universe, ids: string[], round: number): Set<number> => new Set(ids.slice(0, round - 1).map((id) => idxOf(u, id)));

function linkDto(u: Universe, anchorRound: number, ids: string[], link: { kind: string; text: string }): LinkDTO {
  const anchor = u.players[idxOf(u, ids[anchorRound - 1] as string)] as Player;
  return { kind: link.kind, text: link.text, withRound: anchorRound, withName: anchor.name, withFranchise: metaOf(anchor).franchise };
}

/** A chord is only shown when it still leaves a few players who satisfy both clues; one or two would give the answer away. */
const MIN_BOTH = 3;

/** How the player at `round` connects to earlier players: the spine link to the previous player, then at most one chord. */
export function linksFor(u: Universe, ids: string[], round: number): LinkDTO[] {
  if (round < 2) return [];
  const answer = u.players[idxOf(u, ids[round - 1] as string)] as Player;
  const prev = u.players[idxOf(u, ids[round - 2] as string)] as Player;
  const out: LinkDTO[] = [];
  const spine = primaryLink(u, idxOf(u, prev.id), idxOf(u, answer.id));
  if (spine) out.push(linkDto(u, round - 1, ids, { kind: spine.kind, text: linkPhrase(spine, prev.name, answer) }));
  for (const chord of extraLinks(u, ids, round)) {
    const anchorIdx = idxOf(u, chord.withId);
    const anchor = u.players[anchorIdx] as Player;
    if (!spine || chord.link.strength < 62 || (chord.link.kind === "teammates" && !chord.link.teams)) continue;
    if (chord.link.kind === spine.kind && chord.link.teams && chord.link.teams === spine.teams) continue;
    const text = linkPhrase(chord.link, anchor.name, answer);
    if (phraseLeaks(text, answer)) continue;
    const both = qualifierSet(u, idxOf(u, prev.id), spine.kind).filter((q) => satisfies(u, anchorIdx, chord.link.kind, q)).length;
    if (both < MIN_BOTH) continue;
    out.push(linkDto(u, ids.indexOf(chord.withId) + 1, ids, { kind: chord.link.kind, text }));
    break;
  }
  return out;
}

/** Which of this round's connection clues a guessed player also satisfies (indexes into the round's links). */
export function fitsFor(u: Universe, ids: string[], round: number, guessIdx: number): number[] {
  const out: number[] = [];
  linksFor(u, ids, round).forEach((link, i) => {
    const anchorIdx = idxOf(u, ids[link.withRound - 1] as string);
    if (satisfies(u, anchorIdx, link.kind as LinkKind, guessIdx)) out.push(i);
  });
  return out;
}

/** The starting clue for `round`: connections to solved players (none in round 1) and the free era-and-role line, shown together as one opener. */
export function carryFor(u: Universe, ids: string[], round: number): CarryDTO {
  const context = buildHints(u, idxOf(u, ids[round - 1] as string), otherChainIndexes(u, ids, round)).find((h) => h.level === 1)?.text ?? "";
  return { round, links: linksFor(u, ids, round), context };
}

export function answerCardFor(u: Universe, p: Player, chain?: { ids: string[]; round: number }): AnswerCard {
  const seasonsBy = new Map<string, number[]>();
  for (const [season, fr] of p.stints) if (!fr.startsWith("ABA-")) seasonsBy.set(fr, [...(seasonsBy.get(fr) ?? []), season]);
  const teams = [...new Set([...seasonsBy.entries()].map(([fr, seasons]) => teamNamesAcross(fr, seasons)))];
  // Basketball-Reference-confirmed current team (the ledger ends with 2025-26): listed last, never feeds links or ranking.
  if (p.ct) { const now = teamNameAt(p.ct, 2026); if (!teams.some((team) => team.split("/").includes(now))) teams.push(now); }
  return {
    id: p.id, name: p.name, years: p.lc ? "" : `${p.debut}–${p.last + 1}`, teams, college: p.college, country: p.country,
    note: "", franchise: metaOf(p).franchise,
    links: chain ? linksFor(u, chain.ids, chain.round) : [],
    next: chain && chain.round < ROUND_COUNT ? carryFor(u, chain.ids, chain.round + 1) : null,
  };
}
