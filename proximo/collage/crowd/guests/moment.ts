import { VIEW } from "../acts";
import type { GuestEntry } from "../print/table";

/** The small tools every guest's act is made of. An act is a film of held poses: `k` counts them, twelve a second. */

/** Something out of the hand: a picture, where its middle is, and its turn. Below zero it is not there. */
export interface Loose { cell: number; x: number; y: number; tilt: number }

/** One held pose of a guest. One object is filled again and again. */
export interface Moment {
  pose: string;
  /** `VIEW.own` is whatever suits the pose. */
  view: number;
  /** The body over the legs, and all of it off the floor. */
  lift: number;
  air: number;
  tilt: number;
  nod: number;
  readonly loose: readonly Loose[];
}

export interface Self {
  readonly entry: GuestEntry;
  /** 0 to 1, drawn anew for every act. */
  luck: number;
  /** 0 to 1, what the moment is worth. */
  power: number;
  calm: boolean;
  /** Where things left the hand and when, or where they were lately. */
  readonly trail: Float32Array;
  /** Asks the hall for a flash. False when the last one is too recent. */
  flash(): boolean;
}

export interface Act {
  /** Held poses. */
  length(self: Self): number;
  show(moment: Moment, self: Self, k: number): void;
}
/** Nothing much, holding their breath, a basket, so close. */
export interface Role { readonly idle: Act; readonly wait: Act; readonly cheer: Act; readonly sigh: Act }

/** Things one guest can have in the air. */
export const LOOSE = 3;
/** Numbers a guest remembers: x and y for every loose thing, then when it left. */
export const TRAIL = LOOSE * 3;

const LEAP = [0.12, 0.32, 0.44, 0.48, 0.44, 0.32, 0.13, 0] as const;
export const JUMP = LEAP.length + 2;

export const clear = (moment: Moment, pose: string): void => {
  moment.pose = pose;
  moment.view = VIEW.own;
  moment.lift = moment.air = moment.tilt = moment.nod = 0;
  for (const thing of moment.loose) thing.cell = -1;
};

/** Two poses down, eight in the air. */
export const leap = (moment: Moment, self: Self, k: number): void => {
  const phase = k % JUMP;
  if (phase < 2) moment.lift = -0.07;
  else moment.air = (LEAP[phase - 2] ?? 0) * (0.62 + self.power * 0.4);
};
export const jumps = (self: Self): number => JUMP * (1 + Math.round(self.power * 1.4));
export const cheerLength = (self: Self): number => jumps(self) + 14 + Math.floor((0.4 + self.luck) * self.power * 34);
/** At least this long, at most twice. */
export const about = (length: number) => (self: Self): number => length + Math.floor(self.luck * length);

/** Puts a picture where the pose says the thing is, turned with the body, a little off when asked. */
export const bring = (moment: Moment, self: Self, slot: number, kind: string, shape: number, dx = 0, dy = 0, tilt = 0): void => {
  const [thing, shapes, pose] = [moment.loose[slot], self.entry.things[kind], self.entry.poses[moment.pose]];
  if (!thing || !shapes || !pose) return;
  const [x, y] = [pose[5] / 1000, pose[6] / 1000 - 0.4];
  const [cos, sin] = [Math.cos(moment.tilt), Math.sin(moment.tilt)];
  thing.cell = shapes[Math.floor(shape) % shapes.length] ?? -1;
  thing.x = x * cos - y * sin + dx;
  thing.y = 0.4 + x * sin + y * cos + moment.lift + moment.air + dy;
  thing.tilt = moment.tilt + tilt;
};

/** A thing that has left the hand flies on its own, whatever the body does meanwhile. `born` is the held pose in which it left. */
export const fly = (moment: Moment, self: Self, slot: number, kind: string, shape: number, born: number, dx: number, dy: number, tilt: number): void => {
  bring(moment, self, slot, kind, shape);
  const [thing, { trail }] = [moment.loose[slot], self];
  if (!thing) return;
  if (trail[LOOSE * 2 + slot] !== born + 1) { trail[slot * 2] = thing.x; trail[slot * 2 + 1] = thing.y; trail[LOOSE * 2 + slot] = born + 1; }
  thing.x = (trail[slot * 2] ?? 0) + dx;
  thing.y = (trail[slot * 2 + 1] ?? 0) + dy;
  thing.tilt = tilt;
};

/** Held poses a paper note stays in the air. */
const NOTE = 15;
/** Paper notes hop out one after another and sail off. `way` is where the horn points. The last one leaves before `until`. */
export const music = (moment: Moment, self: Self, k: number, every: number, way: number, from: number, until = Infinity): void => {
  if (self.calm) return;
  const round = LOOSE * every;
  for (let slot = 0; slot < LOOSE; slot++) {
    const first = from + slot * every;
    let born = first + Math.floor((k - first) / round) * round;
    if (born >= until) born -= round;
    const age = k - born;
    if (born < first || born >= until || age > NOTE) continue;
    fly(moment, self, slot, "note", slot + born, born, way * (0.08 + age * 0.036), 0.04 + age * 0.05 - age * age * 0.0009, Math.floor((age + slot) / 2) % 2 ? 0.2 : -0.16);
  }
};
