import { Vector3 } from "three";
import type { AnswerView, Shot } from "../contract";
import { freeHeight, freeWidth } from "../engine/framing";
import { followHero, HERO_SPOT, type Hero } from "./hero";
import type { Trail } from "./moments";
import { actionShot, angleFor, openness, portraitShot, scaleShot } from "./shots";
import type { Show } from "./show";
import { stagingFor, type Picture, type Staging } from "./staging";
import type { Take } from "./take";
import { greetFor, TIMING } from "./timing";
import { createWord, wordSeconds, type Word } from "./word";

const { solve: LENGTH } = TIMING;
const ROUNDS = 7;
const STEPS = 12;
/** The fastest time runs after slow motion, on the way down to the points. */
const SNAP = 1.4;

/** What makes one solve look different from the last. The side changes every round, everything grows toward the seventh. */
interface Plan {
  side: 1 | -1;
  /** 0 in the first round, 1 in the last. */
  size: number;
  confetti: number;
  last: boolean;
  staging: Staging;
}
const planFor = (answer: AnswerView): Plan => {
  const size = Math.min(Math.max((answer.round - 1) / (ROUNDS - 1), 0), 1);
  return { side: answer.round % 2 ? 1 : -1, size, confetti: 2 + Math.round(size * 4), last: answer.round >= ROUNDS, staging: stagingFor(answer) };
};

/**
 * Paper cannons at the edges of the picture, as shares of the open part of the window. Few, big bursts, one after the other. Only the ones low at the
 * sides fire in front of the player, everything else comes down behind them: this is the one moment to look at a face.
 */
const CANNONS: readonly { x: number; y: number; falling: boolean; behind: number }[] = [
  { x: 0.02, y: 0.95, falling: false, behind: -1.2 }, { x: 0.98, y: 0.95, falling: false, behind: -1.2 }, { x: 0.5, y: -0.06, falling: true, behind: 0.7 },
  { x: 0.1, y: 0.6, falling: false, behind: 0.6 }, { x: 0.9, y: 0.6, falling: false, behind: 0.6 }, { x: 0.3, y: -0.06, falling: true, behind: 0.7 },
];

/** The paper kit may be able to take the colour out of everything but the player. */
interface Hushing { hush?(amount: number): void }

/** Shows a picture of the staging, on its way at once and complete after `seconds`. `turn` swings the camera further around, in degrees. */
type Film = (picture: Picture, seconds: number, turn?: number) => void;
/** A camera on springs has covered all but a hundredth of the way after this many times its own time. */
const ARRIVED = 4.6;

function shotOf({ stage: { rig } }: Show, { side }: Plan, { path, step }: Hero, picture: Picture, turn = 0): Shot {
  /* A wide window has room to the sides, so there the camera can stay flatter. */
  const pitch = picture.pitch > 0 ? picture.pitch * (1 - openness(rig.frame) * 0.3) : picture.pitch;
  return actionShot(rig.frame, path, picture, { pitch, yaw: (picture.yaw + turn) * side, lens: picture.lens }, step);
}

/**
 * The best four seconds of the game. The last guess flies at the mystery player and hits. One held frame, and all colour leaves the page. The
 * black paper rips off, and the real one stands there at full size, the only colour in the picture. They finish the way they would, filmed the
 * way it deserves. On the points the colour comes back all at once, the hall stands up, the word lands letter by letter. Then nothing moves for
 * a moment, so it can be looked at.
 */
export async function solve(show: Show, answer: AnswerView, take: Take, keep: (word: Word) => void): Promise<void> {
  const { stage, cast, world, tempo, operator, log } = show;
  const { rig } = stage;
  const paper = stage.paper as typeof stage.paper & Hushing;
  const plan = planFor(answer);
  const { side, size, staging } = plan;
  const wide = openness(rig.frame);
  const { lens } = angleFor(rig.frame);
  const hero = followHero(show);
  const film: Film = (picture, seconds, turn = 0) => operator.aim(() => shotOf(show, plan, hero, picture, turn), Math.min(Math.max(ARRIVED / seconds, 1.4), 15), picture.during === "now");
  const trail = show.trail();

  world.crowd("lean", 1);
  show.cue("crowd.murmur", { power: 0.8 });
  operator.aim(() => portraitShot(rig.frame, HERO_SPOT, 2.7, { pitch: 20 - wide * 4, yaw: side * 5, lens }, 0.16), 6.5);
  const beats = cast.reveal(answer);
  /* A cast that does not tell its moments must not make anybody wait for them. */
  void show.within(beats.done, 9).then(() => show.wait(0.2)).then(() => trail.close());

  await trail.reached("hit", LENGTH.fly + 0.8);
  const began = tempo.watched;
  log.mark("impact");
  paper.hush?.(1);
  tempo.freeze(0.12 + size * 0.03);
  rig.kick(1.1);
  rig.shake(0.55 + size * 0.15);
  world.crowd("quiet");
  show.cue("crowd.ooh", { power: 0.7 + size * 0.3 });
  /* One slow push while the paper goes, all the way in, and up along a body that turns out to be taller than the paper was. */
  operator.aim(() => portraitShot(rig.frame, HERO_SPOT, hero.tall, { pitch: 15 - wide * 3, yaw: side * -3, lens }, 0.02), 2.4);

  await show.within(beats.shown, LENGTH.crack + LENGTH.rip + 0.8);
  take.show();
  log.mark("named");
  rig.kick(0.35, -1);
  world.crowd("jump", 0.6 + size * 0.2);
  show.cue("crowd.cheer", { power: 0.75 + size * 0.25 });
  /* Now it is known how long their run-up is and where it goes, and there is room for all of it before the first step. */
  film(staging.windUp, greetFor(hero.path.marks.leave / STEPS) + 0.3);

  await finish(show, plan, trail, film, hero, began + LENGTH.whole - LENGTH.look - wordSeconds(answer.tier ?? "", LENGTH.letter));

  log.mark("scored");
  stage.motions.run(0.15, (share) => paper.hush?.(1 - share), { group: "show" });
  tempo.clear();
  const { freeze, kick, side: sideways, shake } = staging.hit;
  tempo.freeze(freeze + size * 0.03);
  rig.kick(kick, 1, sideways * side);
  rig.shake(Math.min(1, shake * (0.85 + size * 0.3)));
  world.crowd("jump", 1);
  world.reach("target");
  show.cue("crowd.roar", { power: 0.8 + size * 0.2 });
  film(staging.hero, 1);
  celebrate(show, plan);
  /* The word is laid out for the picture that stays. */
  const staying = (): Shot => shotOf(show, plan, hero, staging.hero);
  const word = createWord(stage, answer.tier ?? "", staying(), answer.round - 1, LENGTH.letter);
  keep(word);
  word.onLetter = (index, last) => {
    show.cue("stamp", { power: 0.5 + index * 0.05, seed: index / 10 });
    rig.kick(last ? 0.5 : 0.14);
  };
  /* Everybody comes down as heavy as they are. */
  const landed = trail.reached("land", LENGTH.land + 0.6).then((told) => { if (told && !tempo.rushing) rig.kick(0.15 + Math.min(told.power, 1) * 0.75); });
  await word.throwIn();
  if (answer.foresight > 0) show.cue("foresight");
  await landed;
  if (plan.last) finale(show, plan, staying);

  /* Long finishes leave less time to look, short ones more, and the card comes when it is expected. */
  const left = LENGTH.whole - (tempo.watched - began);
  await Promise.all([show.within(beats.done, 1), show.wait(Math.min(Math.max(left, LENGTH.look), LENGTH.hero))]);
  log.mark("settled");
  take.end();
  trail.close();
  /* The letters fall off the page and make room for the card. The player stays. */
  void word.letGo();
  operator.aim(() => portraitShot(rig.frame, HERO_SPOT, hero.tall, { pitch: 17 - wide * 2, yaw: 0, lens }, 0.09), 3.4);
}

/**
 * From bent knees to the frame of the points, whatever the finish looks like. `due` is when the points have to come at the latest. Slow motion is
 * paid from that purse: a long arc hangs just as long as a dunk, and then time snaps forward and the ball drops.
 */
async function finish({ tempo, cue }: Show, plan: Plan, trail: Trail, film: Film, hero: Hero, due: number): Promise<void> {
  const { staging } = plan;
  const { leave, top } = hero.path.marks;
  const stretch = (): void => {
    if (!staging.slow || tempo.rushing) return;
    const { rate, seconds } = staging.slow;
    const wanted = seconds + plan.size * 0.08;
    const needed = hero.scoresIn ?? 0;
    const purse = Math.max(due - tempo.watched - 0.06, 0.1);
    const held = Math.min(wanted, Math.max((purse - needed / SNAP) / (1 - rate / SNAP), 0.12));
    tempo.slow(rate, held, 0.12, Math.min(Math.max((needed - held * rate) / Math.max(purse - held, 0.05), 1), SNAP));
  };
  await trail.reached(["takeoff", "hang", "slam"], LENGTH.greet + LENGTH.runUp + 0.4);
  cue("crowd.ooh", { power: 0.5 });
  film(staging.air, Math.max((top - leave) / STEPS, 0.25) + 0.1);
  if (staging.slow?.on === "takeoff") stretch();
  await trail.reached(["hang", "slam"], LENGTH.air + 0.4);
  if (staging.slow?.on === "hang") stretch();
  /* While time stands still the camera does not: it swings a little further around the one in the air. */
  film(staging.air, 1.4, staging.slow?.turn);
  await trail.reached("slam", LENGTH.air + 0.6);
}

/** The seventh is the biggest. Everything goes off again, and the camera backs away until the whole hall is in the picture, on its feet. */
function finale(show: Show, plan: Plan, heroShot: () => Shot): void {
  celebrate(show, plan);
  show.cue("crowd.roar", { power: 1 });
  show.stage.rig.kick(0.6, -1);
  show.world.crowd("jump", 1);
  show.operator.aim(() => { const { pitch, ...shot } = scaleShot(heroShot(), 1.42); return { ...shot, pitch: pitch + 3 }; }, 2.1);
}

function celebrate(show: Show, plan: Plan): void {
  const { paper, palette, rig } = show.stage;
  const { frame } = rig;
  const tints = [palette.spot1, palette.spot2, palette.cream];
  show.cue("confetti", { power: 0.6 + plan.size * 0.4 });
  for (let i = 0; i < plan.confetti; i++) {
    const { x, y, falling, behind } = CANNONS[i % CANNONS.length] as (typeof CANNONS)[number];
    void show.wait(i * 0.09).then(() => {
      const depth = rig.screenOf(HERO_SPOT).depth + behind;
      const at = rig.worldAt(frame.left + freeWidth(frame) * x, frame.top + freeHeight(frame) * y, depth, new Vector3());
      paper.burst("confetti", at, { count: 26, power: falling ? 0.5 : 1.15, up: falling ? 0.15 : 1, spread: falling ? 1 : 0.4, tints });
    });
  }
}
