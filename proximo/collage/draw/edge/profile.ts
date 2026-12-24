import { between, clamp, ramp, seeded, wander } from "../seed";
import type { Random, Wander } from "../seed";

/** torn: ripped by hand, the pale core shows. cut: scissors. straight: a clean edge, for sides that leave the window. */
export type EdgeKind = "torn" | "cut" | "straight";

/** Sizes of a rip, in units. One unit is one CSS pixel unless you set `unit`. */
export interface TearSize {
  /** How far the rip wanders into the paper. */
  depth: number;
  /** Average width of the pale core. It swells to twice that and vanishes to nothing along the way. */
  lip: number;
}

/** How one edge leaves the straight line, by distance along it. */
export interface Profile {
  /** Into the paper. */
  inset: Wander;
  /** Width of the pale core from there inwards. */
  band: Wander;
  /** Along the edge. Gives small overhangs, which a rip has and a wave has not. */
  slide: Wander;
  /** Distance between samples. */
  step: number;
}

const NOTHING: Wander = () => 0;

interface Knot { at: number; deep: number; sag: number }

/** Walks through knots in either direction without searching from the start every time. */
function between2(knots: readonly Knot[]): (at: number) => [Knot, Knot] {
  let i = 0;
  return (at) => {
    while (i < knots.length - 2 && (knots[i + 1] as Knot).at < at) i++;
    while (i > 0 && (knots[i] as Knot).at > at) i--;
    return [knots[i] as Knot, knots[i + 1] as Knot];
  };
}

/** Paper gives way in short hollow arcs that meet in points, never in even waves. */
function arcs(length: number, random: Random, near: number, far: number, deep: number, sag: number): Wander {
  const knots: Knot[] = [{ at: 0, deep: random() * deep * 0.5, sag: 0 }];
  for (let at = between(random, near, far); at < length - near * 0.6; at += between(random, near, far) * (random() < 0.2 ? 1.7 : 1)) {
    const nick = random() < 0.13;
    knots.push({ at, deep: (nick ? 1.15 : random() * 0.8) * deep, sag: (random() - 0.24) * sag });
  }
  knots.push({ at: length, deep: random() * deep * 0.5, sag: (random() - 0.24) * sag });
  const find = between2(knots);
  return (at) => {
    const [from, to] = find(at);
    const share = to.at === from.at ? 0 : clamp((at - from.at) / (to.at - from.at), 0, 1);
    return from.deep + (to.deep - from.deep) * share + to.sag * 4 * share * (1 - share);
  };
}

function torn(length: number, seed: number, size: TearSize): Profile {
  const random = seeded(seed, 1);
  const [slow, drift, fine, hair, calm, pull, flake, crumb, hook] = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((salt) => wander(seed, salt)) as [Wander, Wander, Wander, Wander, Wander, Wander, Wander, Wander, Wander];
  const wave = clamp(length / 3.4, 34, 132);
  const bites = arcs(length, random, 7, 34, size.depth * 0.34, size.depth * 0.3);
  const peel = arcs(length, random, 5, 26, size.lip * 0.5, size.lip * 0.42);
  const lean = between(random, -0.16, 0.2);
  const shape = (at: number): number => 0.4 + slow(at / wave) * 0.36 + drift(at / (wave * 0.29)) * 0.15;
  const ragged = (at: number): number => 0.22 + ramp(-0.55, 0.7, calm(at / 31));
  const inset: Wander = (at) => Math.max(0, clamp(shape(at), 0, 1.1) * size.depth + bites(at) + (fine(at / 2.4) * 0.42 + hair(at / 0.95) * 0.2) * ragged(at));
  const band: Wander = (at) => {
    // Where the sheet sticks out it was pulled toward you, and there the print lets go early.
    const share = clamp(0.5 + lean + pull(at / 47) * 0.72 + (0.42 - shape(at)) * 0.9, 0.05, 2.1);
    return Math.max(0.16, share * (size.lip * 0.78 + peel(at)) + (flake(at / 2.7) * 0.34 + crumb(at / 1.05) * 0.22) * (0.3 + share));
  };
  return { inset, band, slide: (at) => hook(at / 3.3) * 0.75 * ragged(at), step: 1.25 };
}

/** Scissors go in straight runs. Now and then the next snip starts a hair beside the last one. */
function cut(length: number, seed: number): Profile {
  const random = seeded(seed, 21);
  const stops: { at: number; deep: number }[] = [{ at: 0, deep: random() * 0.8 }];
  for (let at = between(random, 26, 70); at < length - 16; at += between(random, 28, 92)) {
    const deep = random() * 1.15;
    stops.push({ at, deep });
    if (random() < 0.3) stops.push({ at: at + 0.5, deep: Math.max(0, deep + (random() - 0.4) * 1.1) });
  }
  stops.push({ at: length, deep: random() * 0.8 });
  const inset: Wander = (at) => {
    let i = 0;
    while (i < stops.length - 2 && (stops[i + 1] as { at: number }).at < at) i++;
    const from = stops[i] as { at: number; deep: number };
    const to = stops[i + 1] as { at: number; deep: number };
    return from.deep + (to.deep - from.deep) * clamp((at - from.at) / Math.max(1e-6, to.at - from.at), 0, 1);
  };
  return { inset, band: NOTHING, slide: NOTHING, step: 4 };
}

export function profileOf(kind: EdgeKind, length: number, seed: number, size: TearSize): Profile {
  if (kind === "torn") return torn(length, seed, size);
  if (kind === "cut") return cut(length, seed);
  return { inset: NOTHING, band: NOTHING, slide: NOTHING, step: Infinity };
}
