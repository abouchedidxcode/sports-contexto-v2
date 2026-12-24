import type { AnswerView, Beats, Choreographer, CreateChoreographer, StageBeat, StageEvent } from "../contract";
import { scoreTheBook } from "./foley";
import { pinHint } from "./hints";
import { createLandings } from "./landing";
import { createLanes } from "./lanes";
import { createLog } from "./log";
import { listenTo } from "./moments";
import { createMood } from "./mood";
import { createPages } from "./pages";
import { pass } from "./pass";
import { createShow } from "./show";
import { solve } from "./solve";
import { findSpots, type Spots } from "./spots";
import { atOnce } from "./take";
import type { Word } from "./word";

/** How much the shape of the window has to change to be a turned phone and not a toolbar sliding away. */
const TURNED = 0.3;

/** What tests may ask the director, and the engine before it lets a finger through. */
export interface Witness {
  readonly beats: readonly StageBeat[];
  spots(): Spots;
  /** No page is turning and nobody is being uncovered. */
  touchable(): boolean;
}

/**
 * Turns what happened in the game into a show. It decides who is on when and hands the work to one script per event. The scripts only ever wait
 * for stage time and for contacts, so hurrying is nothing but a faster clock, and every sequence ends in the same place however it got there.
 */
export const createChoreographer = ((stage, world, cast): Choreographer & Witness => {
  const log = createLog();
  const show = createShow(stage, world, cast, log);
  const { court, operator, tempo } = show;
  const landings = createLandings(show);
  const pages = createPages(show);
  const mood = createMood(show);
  const lanes = createLanes({ landed: landings.landed, flying: () => landings.inTheAir > 0, rush: tempo.rush, report: stage.report });
  const score = scoreTheBook(show);
  const stops = [listenTo(cast, show.tell), listenTo(world, ({ moment, power, at }) => score(moment, power, at.x))];
  let word: Word | null = null;
  let onCover = false;
  const seen = { width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0, heat: 0, calm: false, keyboard: false };

  const sweep = (): void => { word?.dispose(); word = null; };
  const page = (name: string, turnIt: () => Promise<void>, opensCourt: boolean): Beats => {
    onCover = name === "cover";
    return lanes.scene(name, async () => { sweep(); landings.letGo(null); await turnIt(); court.open = opensCourt; }, opensCourt);
  };
  const cover = (chain: readonly AnswerView[]): Beats => {
    if (!onCover) return page("cover", () => pages.cover(chain), false);
    /* Sent again because a saved game arrived: the players change on the cover that is already there. */
    const { done } = world.cover(chain);
    return { shown: done, done };
  };

  const play = (event: StageEvent): Beats => {
    switch (event.type) {
      case "cover": return cover(event.chain);
      case "open": return page("open", () => pages.open(event.round), true);
      case "turn": return page("turn", () => pages.turn(event.round), true);
      case "finale": return page("finale", () => pages.finale(event), false);
      case "throw":
        landings.throwPick(event.pick);
        void lanes.court();
        return atOnce();
      case "land": return lanes.aside("landing", async (take) => { if (await lanes.court()) await landings.land(event.guess, take); });
      case "return": return lanes.aside("return", (take) => landings.putBack(event.pick, take));
      case "hint": return lanes.aside("hint", async (take) => {
        const quiet = (): boolean => lanes.running === null && landings.inTheAir === 0 && court.open;
        if (lanes.running !== "reveal" && await lanes.court(true)) await pinHint(show, event.hint, take, quiet);
      });
      case "reveal": return lanes.scene("reveal", async (take) => {
        const { answer } = event;
        landings.letGo(answer.how === "solved" ? answer.id : null);
        court.open = false;
        if (answer.how === "solved") await solve(show, answer, take, (next) => { sweep(); word = next; });
        else await pass(show, answer, take);
      });
      case "focus":
        cast.focus(event.guessId);
        court.focus = event.guessId;
        if (court.open && landings.inTheAir === 0) show.home(5);
        return atOnce();
    }
  };

  /** Asks for the picture again when the window, the interface or the shot clock changed what it has to hold. */
  const followTheWindow = (): void => {
    const { frame } = stage.rig;
    const heat = stage.mood.paused ? 0 : stage.mood.heat;
    const same = frame.width === seen.width && frame.height === seen.height && frame.top === seen.top && frame.right === seen.right && frame.bottom === seen.bottom
      && frame.left === seen.left && frame.keyboard === seen.keyboard && heat === seen.heat && stage.calm === seen.calm;
    if (same) return;
    const turned = seen.width > 0 && Math.abs(Math.log((frame.width * seen.height) / Math.max(frame.height * seen.width, 1))) > TURNED;
    Object.assign(seen, frame);
    seen.heat = heat;
    seen.calm = stage.calm;
    if (turned) operator.snap(); else operator.refresh();
  };

  return {
    play,
    hurry: lanes.hurry,
    update(clock) {
      lanes.update(clock.real);
      tempo.update();
      followTheWindow();
      landings.update();
      mood.update(clock, landings.inHand > 0);
      operator.update(clock);
      word?.follow();
    },
    dispose() {
      show.dispose();
      for (const stop of stops) stop();
      lanes.dispose();
      sweep();
    },
    get beats() { return log.beats; },
    spots: () => findSpots(stage, court),
    touchable: () => lanes.running === null,
  };
}) satisfies CreateChoreographer;
