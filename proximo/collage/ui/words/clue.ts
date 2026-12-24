import { linkPredicate } from "@/components/arcade/linkText";
import { clueTerms, type Term } from "@/lib/client/keyTerms";
import type { LinkDTO } from "@/lib/shared/types";
import type { RoundState } from "@/lib/client/gauntletState";

/** One connection to an earlier player: the sentence, and the team note that sits on its own quieter line. */
export interface ClueLine { link: LinkDTO; main: Term[]; note: Term[] }

const NOTE_START = " (";

/** The engine's wording without "including", split the way the current game splits it. */
export function clueLine(link: LinkDTO): ClueLine {
  const terms = clueTerms(link.text.replace(" (including ", " ("), link.withName);
  const at = terms.findIndex((term) => term.kind === "plain" && term.text === NOTE_START);
  return at < 0 ? { link, main: terms, note: [] } : { link, main: terms.slice(0, at), note: terms.slice(at) };
}

/** "The next player was teammates with X (Lakers 2004–07)", the sentence the current game says under "Next up". */
export function nextLine(link: LinkDTO, second: boolean): ClueLine {
  const sentence = `${second ? "And also " : "The next player "}${linkPredicate(link.text)}`;
  const parts = /^(.*?)( \([^)]*\))$/.exec(sentence);
  return { link, main: clueTerms(parts?.[1] ?? sentence, link.withName), note: parts?.[2] ? [{ text: parts[2], kind: "plain" }] : [] };
}

export const noteText = (note: readonly Term[]): string => note.map((term) => term.text).join("").trim();

/** The free line a round starts with. Round one has nothing else to go on. */
export const openingClue = (round: RoundState): string => round.hints.find((hint) => hint.level === 1)?.text ?? round.carry?.context ?? "";
