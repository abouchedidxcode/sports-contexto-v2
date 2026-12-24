import { Vector3 } from "three";
import type { AnswerView } from "../contract";
import { followHero, HERO_SPOT } from "./hero";
import type { Trail } from "./moments";
import { freeHeight, freeWidth } from "../engine/framing";
import { angleFor, finishShot, openness, portraitShot } from "./shots";
import type { Show } from "./show";
import type { Take } from "./take";
import { TIMING } from "./timing";
import { createWord, type Word } from "./word";

const { solve: LENGTH } = TIMING;
const ROUNDS = 7;

/** What makes one solve look different from the last. The side changes every round, everything grows toward the seventh. */
interface Plan {
  side: 1 | -1;
  /** 0 in the first round, 1 in the last. */
  size: number;
  /** Seconds the hang is stretched to, as the player feels them, and how slow it is. */
  hang: number;
  slowness: number;
  confetti: number;
  last: boolean;
}

const planFor = (round: number): Plan => {
  const size = Math.min(Math.max((round - 1) / (ROUNDS - 1), 0), 1);
  return { side: round % 2 ? 1 : -1, size, hang: 0.34 + size * 0.22, slowness: 0.3 - size * 0.06, confetti: 2 + Math.round(size * 4), last: round >= ROUNDS };
};

/** Paper cannons at the edges of the picture, as shares of the open part of the window: two from below, one from above, and again. Few, big bursts, one after the other. */
const CANNONS: readonly { x: number; y: number; falling: boolean }[] = [
  { x: 0.04, y: 0.92, falling: false }, { x: 0.96, y: 0.92, falling: false }, { x: 0.5, y: -0.06, falling: true },
  { x: 0.02, y: 0.7, falling: false }, { x: 0.98, y: 0.7, falling: false }, { x: 0.3, y: -0.06, falling: true },
];

/** The paper kit may be able to take the colour out of everything but the player. */
interface Hushing { hush?(amount: number): void }

/**
 * The best four seconds of the game. The last guess flies at the mystery player and hits. One held frame, and all colour leaves the page. The
 * black paper rips off, and the real one stands there at full size, the only colour in the picture. Knees, take-off, a long hang, the basket: the
 * colour comes back all at once, the board shakes, the hall stands up, the word lands letter by letter. Then nothing moves for a moment, so it
 * can be looked at.
 */
export async function solve(show: Show, answer: AnswerView, take: Take, keep: (word: Word) => void): Promise<void> {
  const { stage, cast, world, tempo, operator, log } = show;
  const { rig } = stage;
  const paper = stage.paper as typeof stage.paper & Hushing;
  const plan = planFor(answer.round);
  const { side, size } = plan;
  const wide = openness(rig.frame);
  const { lens } = angleFor(rig.frame);
  const low = 13 - wide * 2;
  const hero = followHero(show);
  const trail = show.trail();

  world.crowd("lean", 1);
  show.cue("crowd.murmur", { power: 0.8 });
  operator.aim(() => portraitShot(rig.frame, HERO_SPOT, 2.7, { pitch: 20 - wide * 4, yaw: side * 5, lens }, 0.16), 6.5);
  const beats = cast.reveal(answer);
  /* A cast that does not tell its moments must not make anybody wait for them. */
  void show.within(beats.done, 9).then(() => show.wait(0.2)).then(() => trail.close());

  await trail.reached("hit", LENGTH.fly + 0.8);
  log.mark("impact");
  paper.hush?.(1);
  tempo.freeze(0.12 + size * 0.03);
  rig.kick(1.1);
  rig.shake(0.55 + size * 0.15);
  world.crowd("quiet");
  show.cue("crowd.ooh", { power: 0.7 + size * 0.3 });
  /* One slow push while the paper goes, all the way in. */
  operator.aim(() => portraitShot(rig.frame, HERO_SPOT, 2.5, { pitch: 15 - wide * 3, yaw: side * -3, lens }, 0.02), 2.4);

  await show.within(beats.shown, LENGTH.crack + LENGTH.rip + 0.8);
  take.show();
  log.mark("named");
  rig.kick(0.35, -1);
  world.crowd("jump", 0.6 + size * 0.2);
  show.cue("crowd.cheer", { power: 0.75 + size * 0.25 });
  /* The body has its true size now. The camera needs a moment to catch up with a giant, and that is what makes one. */
  operator.aim(() => portraitShot(rig.frame, hero.feet, hero.tall, { pitch: 14 - wide * 2, yaw: side * -2, lens }, 0.1), 4.5, true);

  await finish(show, plan, trail, low);

  log.mark("scored");
  stage.motions.run(0.15, (share) => paper.hush?.(1 - share), { group: "show" });
  tempo.clear();
  tempo.freeze(0.07 + size * 0.03);
  rig.kick(1.2);
  rig.shake(0.7 + size * 0.3);
  world.crowd("jump", 1);
  show.cue("crowd.roar", { power: 0.8 + size * 0.2 });
  const heroShot = (): ReturnType<typeof finishShot> => finishShot(rig.frame, HERO_SPOT, hero.tall, { pitch: low + 1, yaw: side * 5, lens }, 0.05);
  operator.aim(heroShot, 3.2);
  celebrate(show, plan);
  const word = createWord(stage, answer.tier ?? "", heroShot(), answer.round - 1, LENGTH.letter);
  keep(word);
  word.onLetter = (index, last) => {
    show.cue("stamp", { power: 0.5 + index * 0.05, seed: index / 10 });
    rig.kick(last ? 0.5 : 0.14);
  };
  const landed = trail.reached("land", LENGTH.land + 0.6);
  await word.throwIn();
  if (answer.foresight > 0) show.cue("foresight");
  await landed;
  if (plan.last) { celebrate(show, plan); show.cue("crowd.roar", { power: 1 }); world.crowd("jump", 1); }

  await Promise.all([show.within(beats.done, 1), show.wait(LENGTH.hero)]);
  log.mark("settled");
  take.end();
  trail.close();
  /* The letters fall off the page and make room for the card. The player stays. */
  void word.letGo();
  operator.aim(() => portraitShot(rig.frame, HERO_SPOT, hero.tall, { pitch: 17 - wide * 2, yaw: 0, lens }, 0.09), 3.4);
}

/** Bent knees, take-off, and time nearly stops at the top. Ends on the frame the points are made, whatever the finish looks like. */
async function finish(show: Show, plan: Plan, trail: Trail, low: number): Promise<void> {
  const { operator, tempo, stage } = show;
  const { rig } = stage;
  const { side } = plan;
  const { lens } = angleFor(rig.frame);
  const hero = followHero(show);
  await trail.reached("crouch", LENGTH.greet + 0.4);
  operator.aim(() => finishShot(rig.frame, hero.feet, hero.tall, { pitch: low, yaw: side * 9, lens: lens + 2 }, 0.05), 5.5, true);
  await trail.reached("takeoff", LENGTH.crouch + 0.4);
  show.cue("crowd.ooh", { power: 0.5 });
  await trail.reached(["hang", "slam"], LENGTH.air + 0.4);
  if (!tempo.rushing) tempo.slow(plan.slowness, plan.hang, 0.12);
  /* While nobody moves, the camera does: a slow swing around the one in the air. */
  operator.aim(() => finishShot(rig.frame, hero.feet, hero.tall, { pitch: low - 2, yaw: side * -12, lens: lens + 2 }, 0.04), 2.2, true);
  await trail.reached("slam", LENGTH.air + 0.6);
}

function celebrate(show: Show, plan: Plan): void {
  const { paper, palette, rig } = show.stage;
  const { frame } = rig;
  const tints = [palette.spot1, palette.spot2, palette.cream];
  show.cue("confetti", { power: 0.6 + plan.size * 0.4 });
  for (let i = 0; i < plan.confetti; i++) {
    const { x, y, falling } = CANNONS[i % CANNONS.length] as (typeof CANNONS)[number];
    void show.wait(i * 0.09).then(() => {
      /* A little in front of the players, wherever the camera is by now. */
      const depth = rig.screenOf(HERO_SPOT).depth - 1.6;
      const at = rig.worldAt(frame.left + freeWidth(frame) * x, frame.top + freeHeight(frame) * y, depth, new Vector3());
      paper.burst("confetti", at, { count: 26, power: falling ? 0.5 : 1.15, up: falling ? 0.15 : 1, spread: falling ? 1 : 0.5, tints });
    });
  }
}
