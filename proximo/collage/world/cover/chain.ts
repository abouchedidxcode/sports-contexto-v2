import { franchiseJersey } from "@/components/arcade/jerseyTrim";
import { COVER_PALETTE, type AnswerView, type Point } from "../../contract";
import { speedLines, tape } from "../../draw";
import { JERSEY, LINK, SEAMS, SHOES, SHORTS } from "../pen/doll";
import type { Look, Pen, Ride } from "../pen/pen";
import type { CoverPlan, Link } from "./places";

const { cream, news } = COVER_PALETTE;
const INK = "#17120f";
const MASKING = "#dccfae";
/** How deep a link is folded, as a share of its width. */
const CREASE = 0.17;

/** One link of the chain, or somebody who was already found. */
function link(pen: Pen, { x, y, size }: Link, index: number, who: AnswerView | null, height: number): void {
  const ride = (across: number): Ride => ["fold", across + 0.5, size * CREASE, index * 0.9];
  pen.within(x + size * 0.05, y + size * 0.06, 0, size, () => pen.fill(LINK, { stuff: "shadow", shade: 0.5, lift: height, ride: () => ["chain", 0, size * CREASE, 0] }));
  pen.within(x, y, 0, size, () => {
    pen.line(LINK, 0.1, { ink: cream, lift: height + 0.02, ride }, true, 5);
    if (!who) pen.fill(LINK, { stuff: "black", lift: height + 0.035, ride });
    else {
      const { body, trim } = who.how === "passed" ? { body: "#8f8a80", trim: "#5d584f" } : franchiseJersey(who.team);
      pen.fill(LINK, { ink: news, lift: height + 0.035, ride });
      pen.fill(JERSEY, { ink: body, lift: height + 0.045, ride }).fill(SHORTS, { ink: body, lift: height + 0.045, ride });
      for (const shoe of SHOES) pen.fill(shoe, { ink: trim, lift: height + 0.045, ride });
      pen.line([[-0.2, -1.236], [0, -1.222], [0.2, -1.236]], 0.045, { ink: trim, lift: height + 0.05, ride });
    }
    for (const seam of SEAMS) pen.line(seam, 0.016, { ink: who ? INK : "#8c8374", stuff: "chalk", lift: height + 0.055, ride });
  });
}

/** A strip of masking tape across a joint. */
export function strap(pen: Pen, [x, y]: Point, turn: number, length: number, width: number, seed: number, lift: number, look: Partial<Look> = {}): void {
  const strip = tape({ length, width, seed, unit: 0.02, ends: "hand" });
  pen.within(x, y, turn, 1, () => {
    pen.within(-length / 2 + 0.03, -width / 2 + 0.04, 0, 1, () => pen.fill(strip.points, { stuff: "shadow", shade: 0.3, lift, ...(look.ride ? { ride: look.ride } : {}) }));
    pen.within(-length / 2, -width / 2, 0, 1, () => pen.fill(strip.points, { ink: MASKING, stuff: "tape", lift: lift + 0.012, ...look }));
  });
}

/** The seven, hand in hand and taped together. Whoever was found has left the shadow and shows the colours of their team. */
export function drawChain(pen: Pen, { links }: CoverPlan, chain: readonly AnswerView[]): void {
  const lowest = Math.max(...links.map(({ y }) => y));
  const places = links.map((place, i) => ({ place, i }));
  for (const row of [1, 0]) {
    const own = places.filter(({ place }) => place.row === row);
    const height = row === 1 ? 0.07 : 0.3;
    for (const { place, i } of own) link(pen, place, i, chain[i] ?? null, height);
    for (const { place: { x, y, size }, i } of own.slice(1)) {
      strap(pen, [x - size / 2, y - size * 1.282], -0.36 + ((i * 37) % 11) * 0.072, size * 0.46, size * 0.17, i + 3, height + 0.09, { ride: () => ["chain", 0, size * CREASE, 0] });
    }
  }
  const [first] = links;
  if (first) dribble(pen, [first.x - first.size * 0.5, lowest - first.size * 0.13], first.size);
}

/** The first in the row cannot stand still. */
function dribble(pen: Pen, [x, y]: Point, size: number): void {
  const ride = (): Ride => ["hop", 0, size * 1.05, 0.6];
  pen.disc([x, y], size * 0.175, { ink: cream, lift: 0.34, ride }, 14).disc([x, y], size * 0.145, { ink: "#ef7a1f", shade: 0.12, lift: 0.36, ride }, 18);
  for (const angle of [0.5, 2.07]) {
    const [across, along] = [Math.cos(angle) * size * 0.14, Math.sin(angle) * size * 0.14];
    pen.line([[x - across, y - along], [x + across, y + along]], size * 0.022, { ink: INK, lift: 0.37, ride });
  }
  pen.within(x - size * 0.18, y + size * 0.13 + 0.02, Math.PI * 0.06, 1, () => pen.stroke(speedLines(size * 0.36, size * 0.1, { width: 0.045, count: 3, seed: 4 }), { ink: INK, stuff: "ink", lift: 0.05 }));
}
