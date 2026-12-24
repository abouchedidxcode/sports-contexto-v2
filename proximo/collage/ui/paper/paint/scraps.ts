import { hug, sheet, type EdgeKind, type Spot } from "../contour";
import { pin, staple } from "../fixings";
import { clear, mix } from "../ink";
import type { Job, Look } from "../looks";
import { press, type Draw } from "../press";
import { ripple, seeded } from "../random";
import { ALL_TORN, dots, FIBRE_WHITE, isPale, paper, tapes, toneOf } from "./common";

/** The small pieces: torn scraps, pasted labels, snipped labels. */
export function scrap(job: Job, look: Extract<Look, { kind: "scrap" }>): void {
  const tone = toneOf(job.theme, look.tone);
  const snug = look.hug === true && job.lines.length > 0;
  const corners = snug ? hug(job.lines, [11, 7], job.seed) : sheet(job.width, job.height, job.seed, 1.6);
  const kinds: readonly EdgeKind[] = snug || !look.sides || look.sides === "all" ? ALL_TORN : look.sides === "ends" ? ["cut", "torn", "cut", "torn"] : look.sides === "top" ? ["torn", "cut", "cut", "cut"] : ["cut", "cut", "torn", "cut"];
  const depth = look.tear ?? 6;
  const base = paper(job, { corners, kinds, tint: tone.paper, tear: { depth, fibre: isPale(tone.paper) ? 2.8 : 3.8 }, lift: look.lift ?? 1, creases: snug ? 2 : 1 });
  press(job.back, job.scale, job, look.wear === undefined ? base : { ...base, wear: look.wear }, look.dots ? (draw) => dots(draw, job.width, job.height, clear("#17120f", 0.16)) : undefined);
  const over = job.front ?? job.back;
  if (snug && job.front) scuff(job.front, job, tone.paper);
  if (look.staple) staple(over, [job.width / 2, 7], -4, job.scale, 17);
  if (look.pin) pin(over, [job.width / 2, 7], toneOf(job.theme, look.pin).paper, job.scale);
  tapes(over, job, look.tape);
}

/** Print rubbed thin where the paper was folded, over the letters as well. */
function scuff(draw: Draw, job: Job, tint: string): void {
  const random = seeded(job.seed + 301);
  const box = job.lines.reduce((all, line) => ({ left: Math.min(all.left, line.left), right: Math.max(all.right, line.right), top: Math.min(all.top, line.top), bottom: Math.max(all.bottom, line.bottom) }));
  for (let i = 0; i < 3; i++) {
    const y = box.top + random() * (box.bottom - box.top);
    const wander = ripple(job.seed + i * 33);
    const lean = (random() - 0.6) * 0.5;
    draw.beginPath();
    for (let x = box.left; x < box.right; x += 3) draw.lineTo(x, y + (x - box.left) * lean + wander(x / 14) * 2);
    draw.strokeStyle = clear(mix(tint, "#17120f", 0.45), 0.2);
    draw.lineWidth = 0.9;
    draw.stroke();
  }
}

export function label(job: Job, look: Extract<Look, { kind: "label" }>): void {
  const under = toneOf(job.theme, look.under).paper;
  const top = toneOf(job.theme, look.top).paper;
  const { width, height, back, scale } = job;
  press(back, scale, job, paper(job, { corners: sheet(width, height, job.seed, 1.4), kinds: ["torn", "torn", "torn", "cut"], tint: under, tear: { depth: 5.5, fibre: 3.8 }, lift: 1, creases: 1 }));
  const inset: Spot = [Math.min(13, width * 0.07), Math.min(9, height * 0.15)];
  const corner = look.fold === false ? 0 : Math.min(16, height * 0.26);
  const rise = Math.min(3.4, width * 0.012);
  const left = inset[0];
  const right = width - inset[0];
  const corners: Spot[] = [[left, inset[1] + rise], [right - corner, inset[1] - rise * 0.3], ...(corner ? [[right + 1, inset[1] + corner] as Spot] : []), [right + 1, height - inset[1] - rise], [left + 4, height - inset[1] + rise * 0.4]];
  const kinds: EdgeKind[] = corner ? ["cut", "flush", "cut", "cut", "cut"] : ["cut", "cut", "cut", "cut"];
  press(back, scale, job, paper(job, { corners, kinds, tint: top, tear: { depth: 1, fibre: 0 }, lift: 0.75, creases: 1, wear: 1, seed: job.seed + 5 }));
  if (corner) flap(back, job, [right - corner, inset[1] - rise * 0.3], [right + 1, inset[1] + corner], top);
  if (look.tape !== false) tapes(job.front ?? back, job, [{ corner: "tl", long: Math.min(56, height), dx: 7, dy: 5 }, { corner: "br", long: Math.min(56, height), dx: -5, dy: -4 }]);
}

/** The corner that was folded over, showing the pale back of the sheet. */
function flap(draw: Draw, job: Job, from: Spot, to: Spot, tint: string): void {
  const tip: Spot = [from[0] + (to[0] - from[0]) * 0.16 - 1, to[1] - (to[1] - from[1]) * 0.12 + 1];
  const shape = new Path2D();
  shape.moveTo(from[0], from[1]);
  shape.quadraticCurveTo((from[0] + to[0]) / 2 + 1.4, (from[1] + to[1]) / 2 - 1.4, to[0], to[1]);
  shape.quadraticCurveTo((to[0] + tip[0]) / 2, (to[1] + tip[1]) / 2 + 1, tip[0], tip[1]);
  shape.quadraticCurveTo(tip[0] - 0.4, (tip[1] + from[1]) / 2, from[0], from[1]);
  draw.save();
  draw.shadowColor = "rgba(20,10,4,.55)";
  draw.shadowBlur = 3 * job.scale;
  draw.shadowOffsetX = -0.8 * job.scale;
  draw.shadowOffsetY = 1.4 * job.scale;
  draw.fillStyle = mix(FIBRE_WHITE, tint, 0.16);
  draw.fill(shape);
  draw.restore();
  draw.save();
  draw.clip(shape);
  const bend = draw.createLinearGradient((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, tip[0], tip[1]);
  bend.addColorStop(0, "rgba(40,22,8,.34)");
  bend.addColorStop(0.35, "rgba(255,255,255,.3)");
  bend.addColorStop(1, "rgba(40,22,8,.05)");
  draw.fillStyle = bend;
  draw.fill(shape);
  draw.restore();
}

export function snip(job: Job, look: Extract<Look, { kind: "snip" }>): void {
  const tone = toneOf(job.theme, look.tone);
  const { width, height } = job;
  const [a, b, c, d] = sheet(width, height, job.seed, 1.5) as [Spot, Spot, Spot, Spot];
  const bite = look.clip ? Math.min(12, height * 0.24) : 0;
  const corners: Spot[] = bite ? [a, [b[0] - bite, b[1]], [b[0], b[1] + bite], c, [d[0] + bite * 0.7, d[1]], [d[0], d[1] - bite * 0.7]] : [a, b, c, d];
  press(job.back, job.scale, job, paper(job, { corners, kinds: ["cut"], tint: tone.paper, tear: { depth: 1, fibre: 0 }, lift: look.lift ?? 0.9, creases: 1, wear: look.wear ?? (isPale(tone.paper) ? 0 : 0.6) }));
  tapes(job.front ?? job.back, job, look.tape);
}
