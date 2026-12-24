import { HOOKS, KNOTS, restingKnots, ROWS, type NetPlan } from "./shape";

const STEP = 1 / 120;
/** Seconds the ball needs from the rim to below the net, and how wide the net has to open for it. */
const FALL = 0.27;
const OPENING = 0.262;
/** How stiff each row hangs, in radians a second: the ropes under the rim hardly move, the end swings freely. */
const PACE = [60, 27, 22, 19, 17, 15.5, 14.5, 13.5] as const;
const CALM = 0.34;
/** How strongly a knot is carried along by its neighbours above and below. */
const TIED = 260;

/** Where the hooks are: the ring may be bent. Writes the place of a point that is fixed to the ring. */
export type Bend = (x: number, y: number, z: number, into: { x: number; y: number; z: number }) => void;

/**
 * A net of 96 knots on springs. Each hangs from its hook and pulls at its neighbours, a ball pushes them aside, and the end is thrown up when it
 * leaves. Runs on stage time in fixed steps, so the same shot always gives the same swing.
 */
export class NetSwing {
  readonly knots = new Float32Array(KNOTS * 3);
  readonly #rest = new Float32Array(KNOTS * 3);
  readonly #home = new Float32Array(KNOTS * 3);
  readonly #speed = new Float32Array(KNOTS * 3);
  readonly #spot = { x: 0, y: 0, z: 0 };
  #due = 0;
  #ball = 1;
  #power = 0;
  #thrown = true;
  /** 0 hangs, 1 is gathered up at the rim. */
  #gathered = 0;
  busy = false;

  shape(plan: NetPlan): void { restingKnots(plan, this.#rest); this.#home.set(this.#rest); this.still(); }

  /** Hang still, at once. */
  still(): void { this.knots.set(this.#home); this.#speed.fill(0); this.#ball = 1; this.#thrown = true; this.busy = false; }

  /** Move the hooks with the ring. The rest of the net follows on its own. */
  carry(bend: Bend): void {
    for (let i = 0; i < KNOTS; i++) {
      const at = i * 3;
      const row = Math.floor(i / HOOKS);
      const hook = (i % HOOKS) * 3;
      const [x, y, z] = [this.#rest[at] as number, this.#rest[at + 1] as number, this.#rest[at + 2] as number];
      /* Every knot goes where the ring over it goes, but hangs straight down from there. */
      const [hx, hy, hz] = [this.#rest[hook] as number, this.#rest[hook + 1] as number, this.#rest[hook + 2] as number];
      const near = row === 0 ? 1 : Math.hypot(x, z) / Math.hypot(hx, hz);
      bend(row === 0 ? hx : x / near, hy, row === 0 ? hz : z / near, this.#spot);
      const [dx, dy, dz] = [this.#spot.x - (row === 0 ? hx : x / near), this.#spot.y - hy, this.#spot.z - (row === 0 ? hz : z / near)];
      this.#home[at] = x + dx * 0.9;
      this.#home[at + 1] = y * (1 - this.#gathered * 0.82) + dy;
      this.#home[at + 2] = z + dz * 0.9;
      if (row === 0) { this.knots[at] = x + dx; this.knots[at + 1] = y + dy; this.knots[at + 2] = z + dz; }
    }
    this.busy = true;
  }

  /** Pull it up to the rim, or let it fall. */
  gather(amount: number, atOnce: boolean): void {
    if (amount === this.#gathered) return;
    this.#gathered = amount;
    for (let i = HOOKS; i < KNOTS; i++) this.#home[i * 3 + 1] = (this.#rest[i * 3 + 1] as number) * (1 - amount * 0.82);
    if (atOnce) this.still(); else this.busy = true;
  }

  ball(power: number): void { this.#ball = 0; this.#power = power; this.#thrown = false; this.busy = true; }

  /** A blow from this side: the knots over there jump most, no two alike. */
  shake(power: number, x: number, z: number): void {
    for (let i = HOOKS; i < KNOTS; i++) {
      const at = i * 3;
      const near = 0.7 + 1.6 * Math.max(0, (this.#rest[at] as number) * x + (this.#rest[at + 2] as number) * z);
      const [a, b, c] = [Math.sin(i * 12.9898) * 1.9, Math.sin(i * 78.233), Math.sin(i * 37.719) * 1.9];
      this.#speed[at] = (this.#speed[at] as number) + (a - x * 1.2) * power * near;
      this.#speed[at + 1] = (this.#speed[at + 1] as number) + b * power * near;
      this.#speed[at + 2] = (this.#speed[at + 2] as number) + (c - z * 1.2) * power * near;
    }
    this.busy = true;
  }

  advance(seconds: number): void {
    if (!this.busy) return;
    this.#due = Math.min(this.#due + seconds, 0.12);
    while (this.#due >= STEP) { this.#step(); this.#due -= STEP; }
  }

  #step(): void {
    const { knots } = this;
    const [home, speed] = [this.#home, this.#speed];
    let fastest = 0;
    let away = 0;
    const falling = this.#ball < 1;
    if (falling) this.#ball = Math.min(1, this.#ball + STEP / FALL);
    const ballY = 0.18 - this.#ball * this.#ball * 0.35 - this.#ball * 0.98;
    for (let i = HOOKS; i < KNOTS; i++) {
      const at = i * 3;
      const row = Math.floor(i / HOOKS);
      const pace = PACE[row] as number;
      const [above, beside] = [at - HOOKS * 3, at + HOOKS * 3 < KNOTS * 3 ? at + HOOKS * 3 : at - HOOKS * 3];
      for (let axis = 0; axis < 3; axis++) {
        const off = (knots[at + axis] as number) - (home[at + axis] as number);
        const tied = ((knots[above + axis] as number) - (home[above + axis] as number) + (knots[beside + axis] as number) - (home[beside + axis] as number)) / 2;
        const pull = -(pace * pace) * off - 2 * CALM * pace * (speed[at + axis] as number) + (tied - off) * TIED * 0.5;
        speed[at + axis] = (speed[at + axis] as number) + pull * STEP;
        knots[at + axis] = (knots[at + axis] as number) + (speed[at + axis] as number) * STEP;
        fastest = Math.max(fastest, Math.abs(speed[at + axis] as number));
        away = Math.max(away, Math.abs(off));
      }
      if (falling) this.#push(at, ballY);
    }
    if (!falling && !this.#thrown) this.#throw();
    if (!falling && fastest < 0.02 && away < 0.002) this.still();
  }

  /** The ball is here: open up around it, and be dragged down a little. */
  #push(at: number, ballY: number): void {
    const { knots } = this;
    const dy = (knots[at + 1] as number) - ballY;
    if (Math.abs(dy) >= OPENING) return;
    const need = Math.sqrt(OPENING * OPENING - dy * dy) * (0.55 + 0.45 * this.#power) + 0.02;
    const [x, z] = [knots[at] as number, knots[at + 2] as number];
    const have = Math.hypot(x, z) || 1e-4;
    if (have >= need) return;
    const [nx, nz] = [x / have, z / have];
    knots[at] = nx * need;
    knots[at + 2] = nz * need;
    this.#speed[at] = nx * 1.5 * this.#power;
    this.#speed[at + 2] = nz * 1.5 * this.#power;
    this.#speed[at + 1] = -1.1 * this.#power;
  }

  /** The ball is out: the end whips up and over, further on one side than on the other. */
  #throw(): void {
    this.#thrown = true;
    for (let i = HOOKS * 2; i < KNOTS; i++) {
      const at = i * 3;
      const low = (Math.floor(i / HOOKS) - 1) / (ROWS - 2);
      const [x, z] = [this.#rest[at] as number, this.#rest[at + 2] as number];
      const lead = 1 + 0.35 * Math.sin(Math.atan2(x, z) * 2 + 0.6);
      this.#speed[at + 1] = 7.4 * low * low * lead * this.#power;
      this.#speed[at] = (this.#speed[at] as number) + x * 5.5 * low * this.#power;
      this.#speed[at + 2] = (this.#speed[at + 2] as number) + z * 5.5 * low * this.#power;
    }
  }
}
