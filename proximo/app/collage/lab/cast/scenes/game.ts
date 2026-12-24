import type { AnswerView, GuessView, PickView, RoundView, Zone } from "@/collage/contract";
import type { LabScene } from ".";
import { picks, zoneOf } from "../people";

const round = (index: number, guesses: GuessView[] = [], answer: AnswerView | null = null): RoundView => ({ index, title: "", guesses, hints: [], links: [], chain: [], answer });
const zone = (rank: number): Zone => (rank === 1 ? "target" : zoneOf(rank));

/**
 * The real director, world and cast playing a round by themselves. `?who=ids&ranks=310,42,7` are the guesses, one every `?gap=1.6` seconds of
 * stage time, the reply `?answer=0.3` seconds after the pick. `?saved=1` puts them there at once. `?solve=id` or `?pass=id` ends the round and
 * `?known=solved` opens a page that was already finished. `?round=1`, `?typing=6`, `?heat=0.8`, `?calm=1`, `?skip=1` leaves out the page's opening.
 */
export const game: LabScene = async (stage, query) => {
  const { motions } = stage.context;
  const number = (name: string, fallback: number): number => Number(query.get(name) ?? fallback);
  if (query.get("calm") === "1") stage.setCalm(true);
  const index = number("round", 1);
  const ranks = (query.get("ranks") ?? "").split(",").map(Number);
  const who = query.get("who") ? await picks((query.get("who") ?? "").split(",")) : [];
  let closest = Infinity;
  const guesses = who.map((pick, i): GuessView => {
    const rank = ranks[i] || 300;
    const best = rank < closest;
    closest = Math.min(closest, rank);
    return { ...pick, rank, zone: zone(rank), order: i + 1, best, fits: 0 };
  });
  const [saved, solve, pass, known] = [query.get("saved") === "1", query.get("solve"), query.get("pass"), query.get("known")];
  const answerFor = (pick: PickView, how: "solved" | "passed"): AnswerView => ({ ...pick, round: index, how, points: how === "solved" ? 900 : 0, tier: how === "solved" ? "SWISH" : null, foresight: 0, links: [] });
  const [last] = solve ?? pass ? await picks([(solve ?? pass) as string]) : [];
  const finished = last && known ? answerFor(last, known === "passed" ? "passed" : "solved") : null;
  const opening = stage.send({ type: "open", round: round(index, saved ? guesses : [], finished) });
  if (query.get("skip") === "1") stage.skip();
  stage.mood({ typing: number("typing", 0), heat: number("heat", 0), secondsLeft: query.has("clock") ? number("clock", 0) : null, paused: false });

  const play = async (): Promise<void> => {
    await opening.done;
    for (const guess of saved ? [] : guesses) {
      stage.send({ type: "throw", pick: guess });
      await motions.wait(number("answer", 0.3)).done;
      stage.send({ type: "land", guess });
      await motions.wait(number("gap", 1.6)).done;
    }
    if (!last || finished) return;
    if (solve) { stage.send({ type: "throw", pick: last }); await motions.wait(number("answer", 0.3)).done; }
    await stage.send({ type: "reveal", answer: answerFor(last, solve ? "solved" : "passed") }).done;
  };
  if (query.get("play") !== "0") void play();
  return { play: () => void play(), hurry: () => stage.skip() };
};
