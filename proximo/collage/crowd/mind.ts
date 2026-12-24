import type { CrowdMood } from "../contract";
import { SNAP_LENGTH, VIEW, attend, clap, has, laugh, listen, ooh, oohLength, roar, roarLength, snap, talk, watch, type Actor, type Shown } from "./acts";
import type { Folk } from "./folk";
import { TABLE } from "./print/sheet";
import type { Seats } from "./seats";

/** What everybody in the stands is doing. A reaction starts at one place and travels, everybody follows in their own time and stops when it suits them. */
export interface Mind {
  /** Other people came. */
  seat(seats: Seats, folk: Folk): void;
  mood(mood: CrowdMood, power: number, now: number, from?: { x: number; z: number }): void;
  heat(level: number): void;
  /** Somebody touched the stands here. */
  poke(x: number, y: number, z: number, now: number): void;
  /** Once per held pose. `beat` runs from 0 at one clap of the hall to 1 at the next. Calls `show` for everybody, with the same object every time. */
  step(now: number, beat: number, calm: boolean, show: (person: number, shown: Shown) => void): void;
}

const [WATCH, TALK, LISTEN, LAUGH, ATTEND, CLAP, ROAR, OOH, SNAP] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const FPS = 12;
/** Metres a second at which each reaction runs through the stands. */
const SPEED: Record<CrowdMood, number> = { jump: 8.5, lean: 11, quiet: 13, murmur: 5 };
/** A leap worth less than this, and more than the second number, was a ball off the rim: hands on heads. */
const [BASKET, RIM] = [0.97, 0.8];
/** Leaning in worth more than this is a shot that nearly was. */
const NEARLY = 0.65;
const FLASH_GAP = 0.55;

export function createMind(random: () => number): Mind {
  let [count, level, talkative, flashedAt] = [0, 0, 0.25, -9];
  let mood: { kind: CrowdMood; power: number; at: number } = { kind: "murmur", power: 0.3, at: -9 };
  let [feet, body]: [Float32Array, Uint8Array] = [new Float32Array(0), new Uint8Array(0)];
  let [act, next, gaze, child] = [new Uint8Array(0), new Uint8Array(0), new Uint8Array(0), new Uint8Array(0)];
  let [began, ends, nextAt, power, nextPower, temper, luck, glow] = Array.from({ length: 8 }, () => new Float32Array(0)) as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
  let partner = new Int16Array(0);
  const actor: Actor = { body: 0, temper: 0, luck: 0, power: 0, toward: 0, gaze: 0, child: false };
  const shown: Shown = { pose: 0, view: 0, hop: 0, tilt: 0, nod: 0, glow: 0, flash: 0 };

  const x = (i: number): number => feet[i * 4] ?? 0;
  const describe = (i: number): Actor => {
    const other = partner[i] ?? -1;
    actor.body = body[i] ?? 0;
    actor.temper = temper[i] ?? 0;
    actor.luck = luck[i] ?? 0;
    actor.power = power[i] ?? 0;
    actor.toward = other < 0 ? 0 : Math.sign(x(other) - x(i)) || 1;
    actor.gaze = gaze[i] ?? 0;
    actor.child = child[i] === 1;
    return actor;
  };
  const begin = (i: number, what: number, worth: number, now: number): void => {
    act[i] = what;
    began[i] = now;
    power[i] = worth;
    luck[i] = random();
    const who = describe(i);
    const poses = what === ROAR ? roarLength(who) : what === OOH ? oohLength(who) : what === SNAP ? SNAP_LENGTH : what === LAUGH ? 8 + who.luck * 10 : what === TALK || what === LISTEN ? 14 + who.luck * 26 : what === WATCH ? 40 + who.luck * 120 : Infinity;
    ends[i] = now + poses / FPS;
  };
  const plan = (i: number, what: number, worth: number, at: number): void => { next[i] = what; nextPower[i] = worth; nextAt[i] = at; };

  /** Both of a pair, one speaks, one listens. */
  const chat = (i: number, now: number): boolean => {
    const other = partner[i] ?? -1;
    if (other < 0 || (act[other] !== WATCH && act[other] !== LISTEN && act[other] !== TALK) || (nextAt[other] ?? 0) < Infinity) return false;
    if (random() < 0.2) { begin(i, LAUGH, 0.5, now); begin(other, LAUGH, 0.5, now + 0.1); ends[other] = ends[i] ?? now; return true; }
    begin(i, TALK, 0.5, now);
    begin(other, LISTEN, 0.5, now);
    ends[other] = (ends[i] ?? now) + 0.05;
    return true;
  };

  /** Nothing in particular to do any more. */
  const settle = (i: number, now: number): void => {
    const spent = act[i];
    const lively = mood.kind === "jump" || spent === ROAR || spent === LAUGH ? Math.max(talkative, 0.65) : talkative;
    if ((spent === TALK || spent === LISTEN) && random() < 0.35 + lively * 0.45 && chat(i, now)) return;
    if (mood.kind !== "quiet") {
      if (random() < lively * 0.6 && chat(i, now)) return;
      if (mood.kind === "lean" && random() < mood.power * 0.75) { begin(i, ATTEND, mood.power, now); return; }
      if (has(body[i] ?? 0, "camera") && random() < 0.3) { begin(i, SNAP, 0.5, now); return; }
    }
    begin(i, WATCH, 0, now);
  };

  /** One person hears about it. */
  const react = (i: number, kind: CrowdMood, worth: number, at: number): void => {
    const own = temper[i] ?? 0;
    const chance = random();
    if (kind === "jump" && worth >= RIM && worth < BASKET) plan(i, chance < 0.86 ? OOH : ATTEND, worth, at);
    else if (kind === "jump") plan(i, own * 0.45 + chance * 0.55 < worth ? ROAR : CLAP, worth, at);
    else if (kind === "lean" && worth >= NEARLY && chance < worth * 0.72) plan(i, OOH, worth * 0.55, at);
    else if (kind === "lean") plan(i, chance < 0.35 + worth * 0.6 ? ATTEND : WATCH, worth, at);
    else if (kind === "quiet") plan(i, WATCH, 0, at);
    else if (act[i] === ATTEND || act[i] === CLAP) plan(i, WATCH, 0, at + chance * 2.4);
  };

  return {
    seat(seats, folk) {
      count = folk.count;
      feet = seats.feet;
      body = folk.body;
      const numbers = (): Float32Array => new Float32Array(count);
      [act, next, gaze, child] = [new Uint8Array(count), new Uint8Array(count), new Uint8Array(count), new Uint8Array(count)];
      [began, ends, nextAt, power, nextPower, temper, luck, glow] = [numbers(), numbers(), numbers().fill(Infinity), numbers(), numbers(), numbers(), numbers(), numbers()];
      partner = new Int16Array(count).fill(-1);
      for (let i = 0; i < count; i++) {
        [temper[i], luck[i]] = [random(), random()];
        child[i] = TABLE.bodies[body[i] ?? 0]?.who === "child" ? 1 : 0;
        const side = (x(i) + (random() - 0.5) * 5) / 6;
        gaze[i] = side < -0.75 ? VIEW.right : side > 0.75 ? VIEW.left : VIEW.court;
        if ((partner[i] ?? -1) >= 0) continue;
        for (let j = Math.max(0, i - 6); j < Math.min(count, i + 7); j++) {
          const near = Math.hypot(x(j) - x(i), (feet[j * 4 + 2] ?? 0) - (feet[i * 4 + 2] ?? 0)) < 0.82 && feet[j * 4 + 1] === feet[i * 4 + 1];
          if (j === i || !near || (partner[j] ?? -1) >= 0 || random() < 0.25) continue;
          [partner[i], partner[j]] = [j, i];
          break;
        }
      }
      for (let i = 0; i < count; i++) { began[i] = -random() * 9; ends[i] = random() * 7; }
      mood = { kind: "murmur", power: 0.3, at: -9 };
    },
    mood(kind, worth, now, from = { x: 0, z: 0 }) {
      mood = { kind, power: worth, at: now };
      talkative = kind === "murmur" ? worth : kind === "quiet" ? 0 : 0.3;
      for (let i = 0; i < count; i++) {
        const far = Math.hypot(x(i) - from.x, ((feet[i * 4 + 1] ?? 0) - 1) * 0.9, ((feet[i * 4 + 2] ?? 0) - from.z) * 0.6);
        react(i, kind, worth, now + far / SPEED[kind] + 0.04 + random() * (kind === "jump" ? 0.16 : 0.4) + (1 - (temper[i] ?? 0)) * 0.12);
      }
    },
    heat(next) { level = next; },
    poke(px, py, pz, now) {
      for (let i = 0; i < count; i++) {
        const far = Math.hypot(x(i) - px, ((feet[i * 4 + 1] ?? 0) + 0.8 - py), ((feet[i * 4 + 2] ?? 0) - pz) * 0.5);
        if (far > 3.1 || random() < far * 0.22) continue;
        plan(i, ROAR, Math.max(0.18, 0.62 - far * 0.16), now + far / 5.5 + random() * 0.07);
      }
    },
    step(now, beat, calm, show) {
      for (let i = 0; i < count; i++) {
        if ((nextAt[i] ?? Infinity) <= now) {
          /* Somebody already on their feet for a basket stays up when it is announced again. */
          if (!(next[i] === ROAR && act[i] === ROAR && now - (began[i] ?? 0) < 0.6)) begin(i, next[i] ?? WATCH, nextPower[i] ?? 0, now);
          nextAt[i] = Infinity;
        } else if ((ends[i] ?? 0) <= now) settle(i, now);
        const idle = (act[i] ?? 0) <= ATTEND;
        const eager = level > 0.3 && (temper[i] ?? 0) < (level - 0.3) * 1.55;
        if (idle && eager && random() < 0.16) begin(i, CLAP, level, now);
        else if (act[i] === CLAP && !eager && mood.kind !== "jump" && random() < 0.07) settle(i, now);
        else if (act[i] === CLAP && mood.kind === "jump" && now - mood.at > 2.4 + (temper[i] ?? 0) * 3) settle(i, now);
        const who = describe(i);
        const k = Math.max(0, Math.floor((now - (began[i] ?? 0)) * FPS + 0.01));
        switch (act[i]) {
          case TALK: talk(shown, who, k); break;
          case LISTEN: listen(shown, who, k); break;
          case LAUGH: laugh(shown, who, k); break;
          case ATTEND: attend(shown, who, k); break;
          case CLAP: clap(shown, who, k, beat); break;
          case ROAR: roar(shown, who, k); break;
          case OOH: ooh(shown, who, k); break;
          case SNAP: {
            const may = !calm && now - flashedAt > FLASH_GAP;
            snap(shown, who, k, may);
            if (shown.flash) flashedAt = now;
            break;
          }
          default: watch(shown, who, k);
        }
        const last = glow[i] ?? 0;
        glow[i] = last + Math.min(0.42, Math.max(-0.055, shown.glow - last));
        shown.glow = glow[i] ?? 0;
        if (calm) { shown.hop = 0; shown.tilt *= 0.5; }
        show(i, shown);
      }
    },
  };
}
