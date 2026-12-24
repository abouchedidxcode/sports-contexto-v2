import { POSE, STANDING, VIEW, type Shown } from "./acts";

/** Units along the row in one held pose, and down or up in one step of the stairs. */
const [PACE, STAIR] = [0.075, 0.2];
/** Low enough to be out of sight behind the card in front of any row. */
const HIDDEN = -1.75;
const [NOBODY, OUT, DOWN, AWAY, UP, BACK, SIT] = [0, 1, 2, 3, 4, 5, 6];

/**
 * Somebody is thirsty. They get up, squeeze past everybody to the end of the row, take the steps down, are gone for a while and come back with a cup.
 * One person at a time, one held pose at a time. If the hall goes wild meanwhile they come running.
 */
export interface Trip {
  /** Who is on the way, -1 for nobody. */
  readonly who: number;
  /** On the steps or out of sight, so nothing in the hall reaches them. */
  readonly gone: boolean;
  /** Units along the row, away from the own seat. */
  readonly at: number;
  /** 1 walks to the right of the picture, -1 to the left. */
  readonly way: number;
  start(who: number, end: number): void;
  hurry(now: number): void;
  /** One held pose further. True when they sit again. */
  step(now: number, stay: number): boolean;
  /** `close` when a neighbour is in the way. */
  show(shown: Shown, close: boolean): void;
  stop(): void;
}

export function createTrip(): Trip {
  let [who, phase, at, end, lift, tick, until, rushed] = [-1, NOBODY, 0, 0, 0, 0, 0, false];
  const way = (): number => (phase >= UP ? -Math.sign(end) : Math.sign(end)) || 1;
  const toward = (goal: number, pace: number): boolean => {
    at = goal > at ? Math.min(goal, at + pace) : Math.max(goal, at - pace);
    return at === goal;
  };
  const go = (next: number): void => { phase = next; tick = 0; };
  return {
    get who() { return who; },
    get gone() { return phase >= DOWN && phase <= UP; },
    get at() { return at; },
    get way() { return way(); },
    start(person, goal) { who = person; end = goal; at = 0; lift = 0; rushed = false; go(OUT); },
    hurry(now) { if (phase === AWAY && !rushed) { rushed = true; until = Math.min(until, now + 1.4); } },
    step(now, stay) {
      tick++;
      if (phase === OUT) {
        lift = Math.min(STANDING, lift + 0.09);
        if (tick > 5 && toward(end, PACE)) go(DOWN);
      } else if (phase === DOWN) {
        if (tick % 2 === 0) lift -= STAIR;
        if (lift < HIDDEN) { go(AWAY); until = now + stay; }
      } else if (phase === AWAY) {
        if (now >= until) go(UP);
      } else if (phase === UP) {
        if (rushed || tick % 2 === 0) lift = Math.min(STANDING, lift + STAIR);
        if (lift === STANDING) go(BACK);
      } else if (phase === BACK) {
        lift = Math.min(STANDING, lift + 0.09);
        if (toward(0, rushed ? PACE * 1.8 : PACE)) go(SIT);
      } else {
        lift = Math.max(0, lift - 0.09);
        if (lift === 0) { who = -1; phase = NOBODY; return true; }
      }
      return false;
    },
    show(shown, close) {
      const stride = Math.floor(tick / (rushed ? 2 : 3)) % 2;
      const walks = phase === OUT ? tick > 5 : phase === BACK;
      shown.pose = phase >= UP ? POSE.cup : close && walks ? (way() < 0 ? POSE.tellLeft : POSE.tellRight) : POSE.rest;
      shown.view = way() < 0 ? VIEW.left : VIEW.right;
      shown.along = at;
      shown.hop = lift + (walks && stride ? 0.022 : 0);
      shown.tilt = walks ? (stride ? 0.045 : -0.045) : 0;
      shown.nod = 0;
      shown.glow = 0.16;
      shown.flash = 0;
    },
    stop() { who = -1; phase = NOBODY; at = 0; },
  };
}
