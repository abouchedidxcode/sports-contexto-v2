import type { Zone } from "@/lib/shared/types";
import type { AnswerView, GuessView, RoundView, Stage, StageEvent } from "../../contract";
import { costumeOf } from "../../set/costumes";

/** Made-up rounds for the lab: enough of everything, nobody real. */
export const someone = (id: string, group: "G" | "F" | "C" = "F"): GuessView => ({ id, name: id, team: "BOS", group, rank: 0, zone: "far", order: 1, best: true, fits: 0 });
export const guessOf = (id: string, rank: number, best = true): GuessView => ({ ...someone(id), rank, zone: zoneOf(rank), best });
const calledBy = (id: string): string => id.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
/** `4/shaquille-o-neal` is somebody of the example set on rank 4, `4` alone nobody in particular. */
function guessFrom(value: string, best = true): GuessView {
  const [rank = "1", id = ""] = value.split("/");
  const guess = guessOf(id || `guess-${rank}`, Number(rank) || 1, best);
  return id ? { ...guess, name: calledBy(id), team: costumeOf(id)?.team ?? "BOS" } : guess;
}
export const answerOf = (round: number, how: "solved" | "passed" = "solved"): AnswerView => ({
  id: `star-${round}`, name: `star-${round}`, team: "BOS", group: "F", round, how, points: how === "solved" ? 100 : 0,
  tier: how === "solved" ? ["SWISH", "BUCKET", "WORKED IT", "LATE CLOCK"][(round - 1) % 4] ?? null : null, foresight: 0, links: [],
});
export const roundOf = (index: number): RoundView => ({ index, title: "", guesses: [], hints: [], links: [], chain: Array.from({ length: index - 1 }, (_, i) => answerOf(i + 1)), answer: null });

export function zoneOf(rank: number): Zone {
  if (rank <= 1) return "target";
  if (rank <= 5) return "rim";
  if (rank <= 15) return "paint";
  if (rank <= 40) return "midrange";
  if (rank <= 120) return "three";
  return rank <= 400 ? "deep" : "far";
}

/** `solve:yao-ming/7` solves the seventh round with somebody of the example set, `solve:2` the second with nobody in particular. */
function starOf(value: string, how: "solved" | "passed" = "solved"): AnswerView {
  const [who = "", round = "1"] = value.split("/");
  if (/^\d*$/.test(who)) return answerOf(Number(who) || 1, how);
  const team = costumeOf(who)?.team ?? "BOS";
  return { ...answerOf(Number(round) || 1, how), id: who, name: calledBy(who), team };
}

/** `?play=open,g:900,g:80,g:4/yao-ming,hint,solve:1,turn:2` runs a list of events one after the other. A number alone waits that many seconds. */
export function eventsFor(word: string): readonly (StageEvent | number)[] {
  const [name = "", value = ""] = word.split(":");
  const count = Number(value) || 1;
  if (name !== "" && Number.isFinite(Number(name))) return [Number(name)];
  switch (name) {
    case "cover": return [{ type: "cover", chain: [] }];
    case "open": return [{ type: "open", round: roundOf(count) }];
    case "turn": return [{ type: "turn", round: roundOf(count) }];
    case "g":
    case "worse": { const guess = guessFrom(value, name === "g"); return [{ type: "throw", pick: guess }, 0.08, { type: "land", guess }]; }
    case "hint": return [{ type: "hint", from: "clock", hint: { level: count, label: "", text: "" } }];
    case "solve": { const answer = starOf(value); const { id, name: called, team, group } = answer; return [{ type: "throw", pick: { id, name: called, team, group } }, 0.08, { type: "reveal", answer }]; }
    case "pass": return [{ type: "reveal", answer: starOf(value, "passed") }];
    case "finale": return [{ type: "finale", chain: Array.from({ length: 7 }, (_, i) => answerOf(i + 1)), total: 700, band: "" }];
    default: return [];
  }
}

/** Told before an event goes to the stage and again when the stage is through with it, for a lab that plays the interface as well. */
export type Watch = (event: StageEvent, over: boolean) => void;

/** Plays a list. `wait` is given stage seconds, so a capture with a clock of its own can play it too. */
export async function playList(stage: Stage, list: string, wait: (seconds: number) => Promise<void>, watch: Watch = () => undefined): Promise<void> {
  for (const word of list.split(",")) {
    for (const event of eventsFor(word.trim())) {
      if (typeof event === "number") { await wait(event); continue; }
      watch(event, false);
      const beats = stage.send(event);
      if (event.type === "throw") continue;
      await beats.done;
      watch(event, true);
    }
  }
}
