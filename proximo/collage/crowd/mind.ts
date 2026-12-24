import type { CrowdMood } from "../contract";
import type { Seats } from "./seats";

/** What everybody in the stands is doing. First version: a mood spreads from the hoop outward and everybody follows in their own time. */
export interface Mind {
  /** Other people came. */
  seat(seats: Seats): void;
  mood(mood: CrowdMood, power: number, now: number): void;
  heat(level: number): void;
  /** Once per held pose. Writes hop, arms, lean and tilt for everybody, four numbers each. */
  step(now: number, pose: number, calm: boolean, act: Float32Array): void;
}

const ENERGY: Record<CrowdMood, number> = { quiet: 0, murmur: 0.3, lean: 0.6, jump: 1 };
/** Seconds until people on their feet sit down again by themselves. */
const ROAR = 2.5;
/** Metres a second at which a reaction travels through the stands. */
const SPEED = 15;

export function createMind(random: () => number): Mind {
  let people: Seats = { count: 0, feet: new Float32Array(0), stand: new Float32Array(0), keen: new Float32Array(0), upright: new Uint8Array(0) };
  let temper = new Float32Array(0);
  let energy = new Float32Array(0);
  let [target, before, since, heat, power] = [0, 0, -100, 0, 1];
  return {
    seat(seats) {
      people = seats;
      temper = Float32Array.from({ length: seats.count }, () => random());
      energy = new Float32Array(seats.count);
    },
    mood(mood, nextPower, now) { before = target; target = ENERGY[mood]; power = nextPower; since = now; },
    heat(level) { heat = level; },
    step(now, pose, calm, act) {
      const calmed = target === 1 && now - since > ROAR ? ENERGY.lean : target;
      const beat = Math.floor(now * (2 + heat * 2.5)) % 2;
      for (let i = 0; i < people.count; i++) {
        const own = temper[i] as number;
        const delay = Math.hypot(people.feet[i * 4] as number, people.feet[i * 4 + 2] as number) / SPEED + own * 0.3 + (calmed === target ? 0 : own * 1.6);
        const goal = now - since > delay ? calmed : before;
        const last = energy[i] as number;
        const next = last + (goal - last) * 0.45;
        energy[i] = next;
        const moved = Math.floor(pose / (3 + own * 9) + own * 7);
        const wobble = Math.sin(moved * 2.4 + own * 40);
        const up = Math.max(0, next - 0.62) * 2.6 * (0.5 + power * 0.5);
        const clap = heat > 0.35 && own < heat ? beat * 0.35 : 0;
        act[i * 4] = calm ? up * 0.2 : up * (0.14 + Math.abs(Math.sin(pose * 0.9 + own * 9)) * 0.26);
        act[i * 4 + 1] = Math.min(1, up * (0.7 + own * 0.5) + clap);
        act[i * 4 + 2] = next > 0.4 && next < 0.8 ? 0.5 : 0;
        act[i * 4 + 3] = wobble * (0.015 + next * 0.05);
      }
    },
  };
}
