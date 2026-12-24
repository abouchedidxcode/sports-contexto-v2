import type { CrowdMood } from "../contract";
import { ASIDE_LENGTH, SIP_LENGTH, SNAP_LENGTH, SWELL_LENGTH, VIEW, aside, attend, clap, doze, has, hold, laugh, listen, ooh, oohLength, roar, roarLength, sip, snap, swell, talk, watch, type Actor, type Shown } from "./acts";
import type { Folk } from "./folk";
import { TABLE } from "./print/sheet";
import type { Seats } from "./seats";
import { lieOf, type Lie } from "./sweep";
import { createTrip } from "./trip";

/** What the hall hears while everybody acts: one object, filled before every step. */
export interface Hall {
  now: number;
  /** Runs from 0 at one clap of the hall to 1 at the next. */
  beat: number;
  /** 0 to 1 over the last seconds of the shot clock, when everybody claps them down. */
  closing: number;
  calm: boolean;
  /** When somebody's camera last went off. */
  flashedAt: number;
}

/** What everybody in the stands is doing. A reaction starts at one place and travels, everybody follows in their own time and stops when it suits them. */
export interface Mind {
  /** Other people came. */
  seat(seats: Seats, folk: Folk, round: number): void;
  mood(mood: CrowdMood, power: number, now: number): void;
  heat(level: number): void;
  /** Somebody touched the stands here. */
  poke(x: number, y: number, z: number, now: number): void;
  /** Once per held pose. Calls `show` for everybody, with the same object every time. */
  step(hall: Hall, show: (person: number, shown: Shown) => void): void;
}

/* The first seven are nothing in particular: whoever does one of them can be drawn into something else. */
const [WATCH, TALK, LISTEN, LAUGH, DOZE, SIP, ASIDE, ATTEND, HOLD, CLAP, ROAR, OOH, SNAP, SWELL, WALK] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const FPS = 12;
/** How much slower than a basket each reaction runs through the stands. */
const DRAG: Record<CrowdMood, number> = { jump: 1, lean: 1.1, quiet: 0.55, murmur: 2 };
/** A leap worth less than this, and more than the second number, was a ball off the rim: hands on heads. */
const [BASKET, RIM] = [0.97, 0.85];
/** Leaning in worth more than this is a shot that nearly was. */
const NEARLY = 0.65;
const FLASH_GAP = 0.55;
/** People it takes for a wave, seconds after a basket until it starts, units a second, and how often it goes round when the last basket is in. */
const WAVE = { people: 60, after: 3.1, speed: 11, rounds: 3 } as const;
/** Seconds between two people going for a drink, and how long the queue is. */
const THIRST = { every: 24, away: 8 } as const;

const column = (count: number): Float32Array => new Float32Array(count);

export function createMind(random: () => number): Mind {
  let [count, level, talkative, early, thirstyAt, waveAt, waves, waveWay] = [0, 0, 0.25, false, Infinity, Infinity, 0, 1];
  let kind: CrowdMood = "murmur";
  let [worth, calledAt] = [0.3, -9];
  let lie: Lie = { echo: column(0), round: column(0), length: 0 };
  let [feet, row, body]: [Float32Array, Uint8Array, Uint8Array] = [column(0), new Uint8Array(0), new Uint8Array(0)];
  let [act, next, gaze, child] = [new Uint8Array(0), new Uint8Array(0), new Uint8Array(0), new Uint8Array(0)];
  let [began, ends, nextAt, power, nextPower, temper, luck, glow, height, from] = Array.from({ length: 10 }, () => column(0)) as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
  let partner = new Int16Array(0);
  const trip = createTrip();
  const actor: Actor = { body: 0, temper: 0, luck: 0, power: 0, toward: 0, gaze: 0, from: 0, child: false };
  const shown: Shown = { pose: 0, view: 0, hop: 0, tilt: 0, nod: 0, glow: 0, flash: 0, along: 0 };

  const x = (i: number): number => feet[i * 4] ?? 0;
  const idle = (i: number): boolean => (act[i] ?? 0) <= ASIDE;
  const describe = (i: number): Actor => {
    const other = partner[i] ?? -1;
    actor.body = body[i] ?? 0;
    actor.temper = temper[i] ?? 0;
    actor.luck = luck[i] ?? 0;
    actor.power = power[i] ?? 0;
    actor.toward = other < 0 || other === trip.who ? 0 : Math.sign(x(other) - x(i)) || 1;
    actor.gaze = gaze[i] ?? 0;
    actor.from = from[i] ?? 0;
    actor.child = child[i] === 1;
    return actor;
  };
  const lengthOf = (what: number, who: Actor): number => {
    switch (what) {
      case ROAR: return roarLength(who);
      case OOH: return oohLength(who);
      case SNAP: return SNAP_LENGTH;
      case SWELL: return SWELL_LENGTH;
      case ASIDE: return ASIDE_LENGTH;
      case SIP: return SIP_LENGTH;
      case LAUGH: return 8 + who.luck * 10;
      case TALK: case LISTEN: return 14 + who.luck * 26;
      case HOLD: return 34 + who.luck * 30;
      case WATCH: return 40 + who.luck * 120;
      case DOZE: return 400;
      default: return Infinity;
    }
  };
  const begin = (i: number, what: number, much: number, now: number): void => {
    from[i] = height[i] ?? 0;
    act[i] = what;
    began[i] = now;
    power[i] = much;
    luck[i] = random();
    ends[i] = now + lengthOf(what, describe(i)) / FPS;
  };
  const plan = (i: number, what: number, much: number, at: number): void => { next[i] = what; nextPower[i] = much; nextAt[i] = at; };

  /** Both of a pair, one speaks, one listens. */
  const chat = (i: number, now: number): boolean => {
    const other = partner[i] ?? -1;
    if (other < 0 || other === trip.who || !idle(other) || act[other] === DOZE || act[other] === LAUGH || (nextAt[other] ?? 0) < Infinity) return false;
    const what = random() < 0.2 ? LAUGH : TALK;
    begin(i, what, 0.5, now);
    begin(other, what === LAUGH ? LAUGH : LISTEN, 0.5, now);
    ends[other] = (ends[i] ?? now) + 0.05;
    return true;
  };

  /** Nothing in particular to do any more. */
  const settle = (i: number, now: number): void => {
    if (i === trip.who) { begin(i, WALK, 0, now); return; }
    const spent = act[i] ?? 0;
    const lively = kind === "jump" || spent === ROAR || spent === LAUGH ? Math.max(talkative, 0.65) : talkative;
    if (spent === SWELL && random() < 0.6) { begin(i, CLAP, 0.7, now); return; }
    if ((spent === TALK || spent === LISTEN) && random() < 0.35 + lively * 0.45 && chat(i, now)) return;
    if (kind !== "quiet" && level < 0.3) {
      if (random() < lively * 0.6 && chat(i, now)) return;
      if (kind === "lean" && random() < worth * 0.75) { begin(i, ATTEND, worth, now); return; }
      if (has(body[i] ?? 0, "camera") && random() < 0.3) { begin(i, SNAP, 0.5, now); return; }
      if (has(body[i] ?? 0, "cup") && random() < 0.25) { begin(i, SIP, 0, now); return; }
      if (early && (temper[i] ?? 0) < 0.22 && child[i] === 0) { begin(i, DOZE, 0, now); return; }
    }
    begin(i, WATCH, 0, now);
  };

  /** One person hears about it. */
  const react = (i: number, mood: CrowdMood, much: number, at: number): void => {
    const own = temper[i] ?? 0;
    const chance = random();
    if (mood === "jump" && much >= RIM && much < BASKET) plan(i, chance < 0.86 ? OOH : ATTEND, much, at);
    else if (mood === "jump") plan(i, own * 0.45 + chance * 0.55 < much + 0.12 ? ROAR : CLAP, much, at);
    else if (mood === "lean" && much >= NEARLY && chance < much * 0.72) plan(i, OOH, much * 0.55, at);
    else if (mood === "lean") plan(i, chance < 0.35 + much * 0.6 ? ATTEND : WATCH, much, at);
    else if (mood === "quiet") plan(i, HOLD, 0.6, at);
    else if (!idle(i) && act[i] !== ROAR && act[i] !== OOH) plan(i, WATCH, 0, at + chance * 2.4);
  };

  /** Off to the drinks: somebody a few seats from the end of a row near the hoop, who has a cup to come back with. */
  const setOff = (now: number): void => {
    let [best, liked, exit] = [-1, 0, 0];
    for (let i = 0; i < count; i++) {
      if (!has(body[i] ?? 0, "cup") || !idle(i) || Math.abs(x(i)) > 7 || (feet[i * 4 + 1] ?? 0) > 2.2) continue;
      let end = x(i);
      for (let j = Math.max(0, i - 24); j < Math.min(count, i + 25); j++) if (row[j] === row[i] && Math.abs(x(j)) < Math.abs(end)) end = x(j);
      const steps = Math.abs(end - x(i));
      const wish = steps < 0.4 || steps > 3.6 ? 0 : random() + (Math.abs(x(i)) < 4 ? 0.7 : 0);
      if (wish > liked) [best, liked, exit] = [i, wish, end - x(i)];
    }
    thirstyAt = now + THIRST.every * (0.8 + random() * 0.6);
    if (best < 0) return;
    trip.start(best, exit);
    begin(best, WALK, 0, now);
  };

  /** Whoever sits where somebody wants to pass makes room. True when there is one. */
  const makeRoom = (i: number, now: number): boolean => {
    const here = x(i) + trip.at;
    let close = false;
    for (let j = Math.max(0, i - 24); j < Math.min(count, i + 25); j++) {
      const gap = x(j) - here;
      if (j === i || row[j] !== row[i] || Math.abs(gap) > 0.55) continue;
      if (gap * trip.way > 0) close = true;
      if (!idle(j) || act[j] === ASIDE) continue;
      begin(j, ASIDE, 0, now);
      from[j] = -Math.sign(gap) || 1;
    }
    return close;
  };

  /** The wave starts at one end of the horseshoe and goes to the other. */
  const roll = (now: number): void => {
    for (let i = 0; i < count; i++) {
      const place = lie.round[i] ?? 0;
      plan(i, SWELL, 1, now + (waveWay > 0 ? place : lie.length - place) / WAVE.speed + random() * 0.07);
    }
    waveWay = -waveWay;
    waves--;
    waveAt = waves > 0 ? now + lie.length / WAVE.speed + 2.2 : Infinity;
  };

  return {
    seat(seats, folk, round) {
      count = folk.count;
      ({ feet, row } = seats);
      body = folk.body;
      lie = lieOf(seats);
      early = round === 1;
      trip.stop();
      [act, next, gaze, child] = [new Uint8Array(count), new Uint8Array(count), new Uint8Array(count), new Uint8Array(count)];
      [began, ends, nextAt, power, nextPower, temper, luck, glow, height, from] = [column(count), column(count), column(count).fill(Infinity), column(count), column(count), column(count), column(count), column(count), column(count), column(count)];
      partner = new Int16Array(count).fill(-1);
      for (let i = 0; i < count; i++) {
        [temper[i], luck[i]] = [random(), random()];
        child[i] = TABLE.bodies[body[i] ?? 0]?.who === "child" ? 1 : 0;
        const side = (x(i) + (random() - 0.5) * 5) / 6;
        gaze[i] = side < -0.75 ? VIEW.right : side > 0.75 ? VIEW.left : VIEW.court;
        if ((partner[i] ?? -1) >= 0) continue;
        for (let j = Math.max(0, i - 6); j < Math.min(count, i + 7); j++) {
          const near = row[j] === row[i] && Math.hypot(x(j) - x(i), (feet[j * 4 + 2] ?? 0) - (feet[i * 4 + 2] ?? 0)) < 0.82;
          if (j === i || !near || (partner[j] ?? -1) >= 0 || random() < 0.25) continue;
          [partner[i], partner[j]] = [j, i];
          break;
        }
      }
      for (let i = 0; i < count; i++) { began[i] = -random() * 9; ends[i] = random() * 7; }
      [kind, worth, calledAt, waveAt, waves, level] = ["murmur", 0.3, -9, Infinity, 0, 0];
      thirstyAt = -1;
    },
    mood(mood, much, now) {
      [kind, worth, calledAt] = [mood, much, now];
      talkative = mood === "murmur" ? much : mood === "quiet" ? 0 : 0.3;
      for (let i = 0; i < count; i++) react(i, mood, much, now + (lie.echo[i] ?? 0) * DRAG[mood] + 0.03 + random() * (mood === "jump" ? 0.12 : 0.3) + (1 - (temper[i] ?? 0)) * 0.1);
      const basket = mood === "jump" && much >= BASKET && count >= WAVE.people;
      waveAt = basket ? now + WAVE.after + random() * 0.6 : Infinity;
      waves = basket ? (count > 320 ? WAVE.rounds : 1) : 0;
      if (mood === "jump") trip.hurry(now);
    },
    heat(next_) { level = next_; },
    poke(px, py, pz, now) {
      for (let i = 0; i < count; i++) {
        const far = Math.hypot(x(i) - px, ((feet[i * 4 + 1] ?? 0) + 0.8 - py), ((feet[i * 4 + 2] ?? 0) - pz) * 0.5);
        if (far > 3.1 || random() < far * 0.22) continue;
        plan(i, ROAR, Math.max(0.18, 0.62 - far * 0.16), now + far / 5.5 + random() * 0.07);
      }
    },
    step(hall, show) {
      const { now, beat, closing, calm } = hall;
      if (thirstyAt < 0) thirstyAt = now + 9 + random() * 6;
      if (waveAt <= now && kind === "jump") roll(now);
      if (thirstyAt <= now && trip.who < 0 && level < 0.25 && kind !== "jump" && !calm) setOff(now);
      for (let i = 0; i < count; i++) {
        const walker = i === trip.who;
        if (walker && trip.gone) nextAt[i] = Infinity;
        if ((nextAt[i] ?? Infinity) <= now) {
          /* Somebody already on their feet for a basket stays up when it is announced again. */
          if (!(next[i] === ROAR && act[i] === ROAR && now - (began[i] ?? 0) < 0.6)) begin(i, next[i] ?? WATCH, nextPower[i] ?? 0, now);
          nextAt[i] = Infinity;
        } else if ((ends[i] ?? 0) <= now) settle(i, now);
        /* As the clock runs down talk dies, everybody leans in, and in the last seconds they clap them down, first a few, then all. */
        const nerves = temper[i] ?? 0;
        if (closing > nerves * 0.55 && ((act[i] ?? 0) <= HOLD) && !walker) { if (random() < 0.4) begin(i, CLAP, 0.45 + closing * 0.4, now); }
        else if (level > 0.25 + nerves * 0.4 && idle(i) && !walker && random() < 0.14) begin(i, HOLD, level, now);
        else if (act[i] === CLAP && (kind === "jump" ? now - calledAt > 2.4 + nerves * 3 : closing <= 0) && random() < 0.12) settle(i, now);
        const who = describe(i);
        const k = Math.max(0, Math.floor((now - (began[i] ?? 0)) * FPS + 0.01));
        switch (act[i]) {
          case TALK: talk(shown, who, k); break;
          case LISTEN: listen(shown, who, k); break;
          case LAUGH: laugh(shown, who, k); break;
          case DOZE: doze(shown, who, k); break;
          case SIP: sip(shown, who, k); break;
          case ASIDE: aside(shown, who, k); break;
          case ATTEND: attend(shown, who, k); break;
          case HOLD: hold(shown, who, k); break;
          case CLAP: clap(shown, who, k, closing > 0 ? (beat + nerves * 0.12) % 1 : (now * (1.6 + nerves * 0.8) + nerves) % 1); break;
          case ROAR: roar(shown, who, k); break;
          case OOH: ooh(shown, who, k); break;
          case SWELL: swell(shown, who, k); break;
          case SNAP: {
            snap(shown, who, k, !calm && now - hall.flashedAt > FLASH_GAP);
            if (shown.flash) hall.flashedAt = now;
            break;
          }
          case WALK: {
            if (trip.step(now, THIRST.away + who.luck * 5)) { begin(i, SIP, 0, now); sip(shown, describe(i), 0); } else trip.show(shown, makeRoom(i, now));
            break;
          }
          default: watch(shown, who, k);
        }
        if (walker) shown.along = trip.at;
        height[i] = shown.hop;
        const last = glow[i] ?? 0;
        glow[i] = last + Math.min(0.42, Math.max(-0.055, shown.glow - last));
        shown.glow = glow[i] ?? 0;
        if (calm) { shown.hop = 0; shown.tilt *= 0.5; }
        show(i, shown);
      }
    },
  };
}
