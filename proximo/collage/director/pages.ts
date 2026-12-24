import { Vector3 } from "three";
import type { AnswerView, RoundView, Shot, StageEvent } from "../contract";
import { remember, type Show } from "./show";
import { scaleShot } from "./shots";
import { TIMING } from "./timing";

type Finale = Extract<StageEvent, { type: "finale" }>;

/** What the book offers beyond the contract. Everything has a plain answer, so a lab world without a book still works. */
interface Book {
  shotFor?(state: "cover" | "open" | "finale"): Shot;
  readonly lineUpAt?: Vector3;
  /** Builds and draws the spread of a round out of sight, so that nothing is missing when its page comes up. */
  prepare?(round: number): Promise<void>;
}
/** How long a page may wait for its next spread, in seconds, before it turns anyway. */
const PATIENCE = 0.4;
const ROUNDS = 7;

const FLAT_MAGAZINE = [new Vector3(-4.7, 0, -0.8), new Vector3(4.7, 0, -0.8), new Vector3(-4.7, 0, 11.8), new Vector3(4.7, 0, 11.8)];
const STANDING_COVER = [new Vector3(-5.6, 0, 9), new Vector3(5.6, 0, 9), new Vector3(-5, 8, 5), new Vector3(5, 8, 5)];
const LINE_UP = new Vector3(0, 0, 8);

export interface Pages {
  /** The magazine on the desk. */
  cover(chain: readonly AnswerView[]): Promise<void>;
  /** The cover swings open and the first spread pops up, in one move that ends exactly in the playing picture. */
  open(round: RoundView): Promise<void>;
  /** The page lifts and wipes the old court away. */
  turn(round: RoundView): Promise<void>;
  finale(event: Finale): Promise<void>;
}

export function createPages(show: Show): Pages {
  const { stage, cast, world, operator, court, log } = show;
  const book: Book = world as Book;
  const shotFor = (state: "cover" | "finale"): Shot => book.shotFor?.(state)
    ?? (state === "cover" ? stage.rig.fit(FLAT_MAGAZINE, { pitch: 74, yaw: 0, lens: 24 }) : stage.rig.fit(STANDING_COVER, { pitch: 10, yaw: 0, lens: 26 }));
  const cover = (): Shot => shotFor("cover");
  let first = true;
  const ready = new Map<number, Promise<void>>();
  /** Asks for a spread ahead of time. Asking twice costs nothing. */
  const prepare = (round: number): Promise<void> => {
    if (round < 1 || round > ROUNDS || !book.prepare) return Promise.resolve();
    const known = ready.get(round);
    if (known) return known;
    const work = book.prepare(round).catch((problem: unknown) => stage.report(problem, "preparing a spread"));
    /* Only the spread in play and the next one are kept anywhere, so older answers are worth nothing. */
    ready.clear();
    ready.set(round, work);
    return work;
  };
  const next = (round: number): void => { void show.wait(0.3).then(() => prepare(round + 1)); };

  /** Nothing that belongs to a round may outlive its page. */
  const leave = (): void => {
    court.open = false;
    court.round = 0;
    court.spots.clear();
    [court.newest, court.best, court.focus] = [null, null, null];
    cast.clear();
  };

  return {
    async cover(chain) {
      leave();
      const motion = world.cover(chain);
      /* The very first picture is already the cover, a hand's width too far away. The camera settles onto it. */
      if (first) operator.cut(() => scaleShot(cover(), 1.09));
      operator.glide(cover, first ? 1.3 : TIMING.cover);
      first = false;
      await show.within(motion.done, TIMING.cover + 1.5);
      log.mark("covered");
      void prepare(chain.length + 1);
    },
    async open(round) {
      first = false;
      leave();
      remember(court, round);
      await show.within(prepare(round.index), PATIENCE);
      log.mark("opening");
      const motion = world.open(round);
      operator.glide(show.playing, 1.65, { delay: 0.05 });
      const standing = show.wait(TIMING.standUp.open).then(() => cast.place(round));
      await Promise.all([show.within(motion.done, TIMING.open + 1.5), standing, show.wait(1.72)]);
      show.home();
      log.mark("opened");
      next(round.index);
    },
    async turn(round) {
      first = false;
      await show.within(prepare(round.index), PATIENCE);
      leave();
      remember(court, round);
      log.mark("turning");
      const motion = world.turn(round);
      /* Lean back a little as the page comes up, as anybody would, then settle into the new picture. */
      operator.aim(() => { const next = scaleShot(show.playing(), 1.05); return { ...next, pitch: next.pitch + 5 }; }, 4.6);
      const back = show.wait(0.72).then(() => show.home(4.4));
      const standing = show.wait(TIMING.standUp.turn).then(() => cast.place(round));
      await Promise.all([show.within(motion.done, TIMING.turn + 1.5), standing, back]);
      log.mark("turned");
      next(round.index);
    },
    async finale({ chain, total, band }) {
      first = false;
      leave();
      log.mark("closing");
      const motion = world.finale(chain, total, band);
      operator.glide(() => shotFor("finale"), 1.4, { delay: 0.3 });
      await show.wait(1);
      const line = cast.lineUp(chain, book.lineUpAt ?? LINE_UP);
      await Promise.all([show.within(motion.done, TIMING.finale + 0.5), show.within(line.done, 2.5)]);
      await portrait(show, chain, book.lineUpAt ?? LINE_UP);
      log.mark("finished");
    },
  };
}

/** Everybody stands still for the team photo, and then the paper flies: a wave from left to right, one burst for every player who was solved. */
async function portrait(show: Show, chain: readonly AnswerView[], at: Vector3): Promise<void> {
  const { stage, world } = show;
  show.cue("camera.click");
  stage.rig.kick(0.25);
  world.crowd("jump", 1);
  show.cue("crowd.roar", { power: 1 });
  show.cue("confetti");
  const { spot1, spot2, cream } = stage.palette;
  chain.forEach((player, i) => {
    if (player.how !== "solved") return;
    const side = chain.length > 1 ? (i / (chain.length - 1)) * 2 - 1 : 0;
    void show.wait(i * 0.1).then(() => stage.paper.burst("confetti", new Vector3(at.x + side * 5, 0.3, at.z + 0.6), { count: 24, power: 1.1, up: 1, spread: 0.5, tints: [spot1, spot2, cream] }));
  });
  await show.wait(0.5);
}
