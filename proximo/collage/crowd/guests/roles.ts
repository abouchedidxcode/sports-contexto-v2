import { VIEW } from "../acts";
import { JUMP, LOOSE, about, bring, cheerLength, clear, fly, jumps, leap, music, type Act, type Moment, type Role, type Self } from "./moment";

/** What the people beside the hoop do with the thing they brought. */

/** One hand on the head, the thing hangs down. */
const sigh: Act = {
  length: about(30),
  show(moment, _self, k) {
    clear(moment, "oh");
    moment.lift = k < 2 ? 0.03 : -0.02;
    moment.nod = [0, 0.07, 0, -0.07][Math.floor(k / 4) % 4] ?? 0;
    moment.tilt = Math.floor(k / 9) % 2 ? 0.03 : -0.02;
  },
};

/** Spins a ball on one finger. It starts to wobble, is caught, and goes up again. */
const spinner: Role = {
  idle: {
    length: (self) => 96 + Math.floor(self.luck * 60),
    show(moment, self, k) {
      const shaky = Math.max(0, k - (56 + Math.floor(self.luck * 60))) / 10;
      if (k < 7) {
        clear(moment, k < 4 ? "hold" : "ease");
        bring(moment, self, 0, "ball", k, k < 4 ? -0.06 * k : 0, k < 4 ? 0.12 * k : 0.16 - 0.07 * (k - 4));
      } else if (shaky < 1) {
        clear(moment, "ease");
        moment.tilt = Math.floor(k / 9) % 2 ? 0.012 : -0.018;
        moment.lift = Math.floor(k / 5) % 2 ? 0.008 : 0;
        const wobble = shaky * (k % 4 < 2 ? 1 : -1);
        bring(moment, self, 0, "ball", self.calm ? 0 : k, wobble * 0.045, 0, wobble * 0.28);
      } else {
        clear(moment, "hold");
        moment.lift = -0.012;
        moment.nod = Math.floor(k / 11) % 2 ? 0.05 : 0;
        bring(moment, self, 0, "ball", 1);
      }
    },
  },
  wait: { length: about(26), show(moment, self) { clear(moment, "hold"); moment.view = VIEW.court; moment.lift = -0.03; moment.tilt = 0.03; bring(moment, self, 0, "ball", 1); } },
  cheer: {
    length: cheerLength,
    show(moment, self, k) {
      /* Up it goes, as high as the board, and into the hands again. */
      const age = k - 2;
      clear(moment, k < 2 || age > 20 ? "hold" : "up");
      if (k < jumps(self)) leap(moment, self, k); else moment.lift = Math.floor(k / 3) % 2 ? 0.025 : -0.015;
      if (moment.pose === "hold") { moment.view = VIEW.shout; bring(moment, self, 0, "ball", k < 2 ? 1 : k); return; }
      fly(moment, self, 0, "ball", k, 2, 0, self.calm ? 0 : age * 0.2 - age * age * 0.0112, 0);
    },
  },
  sigh: { length: sigh.length, show(moment, self, k) { sigh.show(moment, self, k); bring(moment, self, 0, "ball", 2); } },
};

/** The street court's own radio station, on the shoulder and always on the beat. */
const boombox: Role = {
  idle: {
    length: about(96),
    show(moment, self, k) {
      const [beat, down] = [Math.floor(k / 6), k % 6 < 2];
      clear(moment, beat % 12 > 7 ? "snap" : "ease");
      moment.lift = down ? -0.022 : 0.004;
      moment.tilt = (beat % 2 ? 0.03 : -0.026) * (down ? 1 : 0.5);
      moment.nod = down ? 0.08 : -0.02;
      music(moment, self, k, 19, 0.35, 30);
    },
  },
  wait: { length: about(26), show(moment, _self, k) { clear(moment, "ease"); moment.tilt = k < 3 ? 0.02 : -0.02; moment.lift = -0.015; } },
  cheer: {
    length: cheerLength,
    show(moment, self, k) {
      clear(moment, k < 2 ? "ease" : "up");
      if (k < jumps(self)) leap(moment, self, k); else { moment.lift = k % 6 < 2 ? -0.05 : 0.02; moment.tilt = Math.floor(k / 6) % 2 ? 0.09 : -0.09; }
      music(moment, self, k, 6, Math.floor(k / 6) % 2 ? 0.8 : -0.8, 4);
    },
  },
  sigh,
};

/** One of the marching band. Warms up with a few notes, holds the horn ready when it gets close, and then a fanfare. */
const trumpet: Role = {
  idle: {
    length: (self) => 76 + Math.floor(self.luck * 70),
    show(moment, self, k) {
      const plays = self.luck > 0.35 && k > 26 && k < 48;
      clear(moment, plays ? "play" : "ease");
      moment.tilt = plays ? (Math.floor(k / 5) % 2 ? 0.025 : 0) : Math.floor(k / 31) % 2 ? 0.02 : -0.015;
      moment.nod = !plays && k % 24 < 3 ? 0.05 : 0;
      if (self.luck > 0.35) music(moment, self, k, 7, -1, 29, 46);
    },
  },
  wait: { length: about(30), show(moment, _self, k) { clear(moment, k < 3 ? "ease" : "play"); moment.lift = -0.012; } },
  cheer: {
    length: cheerLength,
    show(moment, self, k) {
      const phrase = Math.floor(k / 5);
      clear(moment, k < 2 ? "ease" : k < JUMP || phrase % 3 ? "high" : "play");
      if (k < JUMP) leap(moment, self, k); else { moment.lift = k % 5 < 2 ? 0.03 : 0; moment.tilt = phrase % 2 ? 0.06 : -0.05; }
      music(moment, self, k, 5, -1, 3);
    },
  },
  sigh,
};

/** Popcorn goes up, hangs, and comes down on everybody. */
const SPILL = [0, 0.16, 0.3, 0.41, 0.48, 0.51, 0.5, 0.43, 0.31, 0.14, -0.08, -0.35, -0.68, -1.06, -1.5] as const;
const popcorn: Role = {
  idle: {
    length: about(60),
    show(moment, self, k) {
      const bite = (k + Math.floor(self.luck * 14)) % 34;
      clear(moment, bite > 14 && bite < 21 ? "eat" : "ease");
      moment.nod = bite > 21 && bite < 32 && bite % 4 < 2 ? 0.035 : 0;
      moment.tilt = Math.floor(k / 40) % 2 ? 0.022 : -0.012;
    },
  },
  /* The hand stops half way to the mouth. */
  wait: { length: about(30), show(moment, _self, k) { clear(moment, k < 2 ? "ease" : "eat"); moment.lift = -0.02; } },
  cheer: {
    length: cheerLength,
    show(moment, self, k) {
      clear(moment, k < 2 ? "ease" : "up");
      if (k < jumps(self)) leap(moment, self, k); else { moment.lift = k % 6 < 3 ? 0.03 : -0.01; moment.tilt = Math.floor(k / 6) % 2 ? 0.05 : -0.05; }
      if (self.calm) return;
      for (let slot = 0; slot < 2; slot++) {
        const [born, age] = [3 + slot * JUMP, k - 3 - slot * JUMP];
        if (age >= 0 && age < SPILL.length && born < jumps(self)) fly(moment, self, slot, "kernels", age < 2 ? 0 : age < 5 ? 1 : 2, born, (slot ? 0.05 : -0.015) * age, SPILL[age] ?? 0, 0);
      }
    },
  },
  sigh,
};

/** A long cold drink in the shade of a hat. */
const straw: Role = {
  idle: {
    length: about(70),
    show(moment, self, k) {
      const sips = k > 24 && k < 44 + self.luck * 14;
      clear(moment, sips ? "sip" : "ease");
      moment.nod = sips && Math.floor(k / 6) % 3 === 0 ? 0.03 : 0;
      moment.tilt = Math.floor(k / 37) % 2 ? 0.025 : -0.01;
    },
  },
  /* The straw stays in the mouth. */
  wait: { length: about(30), show(moment) { clear(moment, "sip"); moment.lift = -0.015; } },
  cheer: {
    length: cheerLength,
    show(moment, self, k) {
      clear(moment, k < 2 ? "sip" : "up");
      if (k < jumps(self)) leap(moment, self, k); else moment.lift = k % 6 < 3 ? 0.03 : -0.01;
      moment.tilt = k < 2 ? 0 : Math.floor(k / 4) % 2 ? 0.08 : -0.07;
      moment.nod = -moment.tilt * 0.6;
    },
  },
  sigh,
};

/** Sparks, and behind them in the dark the two places where they just were, unless a face is there. */
const sparks = (moment: Moment, self: Self, k: number, trails: boolean): void => {
  bring(moment, self, 0, "star", self.calm ? 0 : k / 2);
  const [tip, { trail }] = [moment.loose[0], self];
  if (!tip) return;
  if (k === 0) for (let i = 0; i < trail.length; i++) trail[i] = i % 2 ? tip.y : tip.x;
  if (trails && !self.calm) for (let slot = 1; slot < LOOSE; slot++) {
    const [ghost, x, y] = [moment.loose[slot], trail[slot * 4 - 4] ?? 0, trail[slot * 4 - 3] ?? 0];
    if (!ghost || Math.hypot(x - tip.x, y - tip.y) < 0.12 || (Math.abs(x) < 0.36 && y < moment.air + 1.62)) continue;
    ghost.cell = self.entry.things.star?.[(Math.floor(k / 2) + slot) % 4] ?? -1;
    [ghost.x, ghost.y, ghost.tilt] = [x, y, slot];
  }
  trail.copyWithin(2, 0, 6);
  trail[0] = tip.x;
  trail[1] = tip.y;
};
const SWEEP = [0.2, 0.12, 0.03, -0.05, -0.12, -0.18, 0.02, -0.08, -0.16, -0.1, 0.02, 0.12] as const;
/** Writes into the night with a sparkler. */
const sparkler: Role = {
  idle: {
    length: about(60),
    show(moment, self, k) {
      clear(moment, "ease");
      moment.tilt = [0, 0.02, 0.035, 0.02, 0, -0.02][Math.floor(k / 7) % 6] ?? 0;
      sparks(moment, self, k, false);
    },
  },
  wait: { length: about(30), show(moment, self, k) { clear(moment, "ease"); moment.lift = -0.015; moment.tilt = 0.03; sparks(moment, self, k, false); } },
  cheer: {
    length: cheerLength,
    show(moment, self, k) {
      const sweep = k % SWEEP.length;
      clear(moment, k < 2 ? "ease" : sweep < 6 ? "up" : "upB");
      if (k < jumps(self)) leap(moment, self, k); else moment.lift = sweep % 6 < 3 ? 0.025 : -0.01;
      moment.tilt = k < 2 ? 0 : SWEEP[sweep] ?? 0;
      sparks(moment, self, k, true);
    },
  },
  sigh: { length: sigh.length, show(moment, self, k) { sigh.show(moment, self, k); sparks(moment, self, k, false); } },
};

/** One flash is two held poses of white paper. */
const shoot = (moment: Moment, self: Self, wants: boolean): void => {
  if (self.trail[0] === 1) { bring(moment, self, 0, "flash", 1); self.trail[0] = 0; } else if (wants && self.flash()) { bring(moment, self, 0, "flash", 0); self.trail[0] = 1; }
};
/** Kneels at the baseline and waits for the picture of the year. */
const press: Role = {
  idle: {
    length: (self) => 80 + Math.floor(self.luck * 90),
    show(moment, self, k) {
      const aims = k > 40 && k < 60;
      clear(moment, aims ? "aim" : "ease");
      moment.tilt = aims ? 0 : Math.floor(k / 33) % 2 ? 0.02 : -0.015;
      moment.nod = !aims && k > 60 && k < 70 ? 0.07 : 0;
      shoot(moment, self, k === 50);
    },
  },
  wait: { length: about(40), show(moment, self, k) { clear(moment, k < 2 ? "ease" : "aim"); moment.tilt = Math.floor(k / 17) % 2 ? 0.02 : 0; shoot(moment, self, false); } },
  cheer: {
    length: (self) => 30 + Math.floor((0.5 + self.luck) * self.power * 40),
    show(moment, self, k) {
      const every = 9 + Math.floor(self.luck * 5);
      clear(moment, "aim");
      moment.lift = k % every === 1 ? 0.012 : 0;
      moment.tilt = Math.floor(k / every) % 2 ? 0.035 : -0.02;
      shoot(moment, self, k % every === 2);
    },
  },
  sigh: { length: about(24), show(moment, self, k) { clear(moment, k < 5 ? "aim" : "ease"); moment.nod = k > 9 && k % 8 < 4 ? 0.06 : 0; shoot(moment, self, false); } },
};

export const ROLES: Readonly<Record<string, Role>> = { spinner, boombox, trumpet, popcorn, straw, sparkler, press, pressToo: press };
