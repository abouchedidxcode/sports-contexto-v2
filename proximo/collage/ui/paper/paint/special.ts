import { sheet, type Spot } from "../contour";
import { clear, mix } from "../ink";
import type { Job, Look } from "../looks";
import { press, type Draw } from "../press";
import { between, seeded } from "../random";
import { dots, paper, tapes, toneOf } from "./common";

/** Torn colour with a black field printed on it: the shot clock's housing. The digits are drawn on top as shapes. */
export function clock(job: Job, look: Extract<Look, { kind: "clock" }>): void {
  const tone = toneOf(job.theme, look.tone);
  const { back, width, height, scale } = job;
  press(back, scale, job, paper(job, { corners: sheet(width, height, job.seed, 2.2), kinds: ["torn"], tint: tone.paper, tear: { depth: 5, fibre: 3.6 }, lift: 1.2, creases: 2 }), (draw) => field(draw, job));
  tapes(job.front ?? back, job, look.tape);
}

/** The black print: not quite square on the sheet, rubbed off along its rim, scratched. */
function field(draw: Draw, job: Job): void {
  const random = seeded(job.seed + 211);
  const inset = Math.max(7, Math.min(job.width, job.height) * 0.115);
  const slip = (): number => (random() - 0.5) * 2.4;
  const [left, top, right, bottom] = [inset + slip(), inset + slip() * 0.6, job.width - inset + slip(), job.height - inset + slip() * 0.6];
  draw.fillStyle = "#15110f";
  draw.beginPath();
  draw.moveTo(left, top);
  draw.lineTo(right, top + slip() * 0.5);
  draw.lineTo(right + slip() * 0.5, bottom);
  draw.lineTo(left + slip() * 0.4, bottom + slip() * 0.5);
  draw.closePath();
  draw.fill();
  const tint = toneOf(job.theme, "cream").paper;
  for (let i = 0; i < 90; i++) {
    const side = Math.floor(random() * 4);
    const along = random();
    const inward = random() ** 2.2 * 4;
    const x = side % 2 ? (side === 1 ? right - inward : left + inward) : left + (right - left) * along;
    const y = side % 2 ? top + (bottom - top) * along : side === 0 ? top + inward : bottom - inward;
    draw.fillStyle = clear(tint, 0.12 + random() * 0.4);
    draw.fillRect(x, y, 0.4 + random() * 1.5, 0.3 + random() * 0.9);
  }
  draw.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const x = between(random, left, right);
    const y = between(random, top, bottom);
    const angle = between(random, -0.5, 1.9);
    const long = between(random, 4, 17);
    draw.strokeStyle = clear(tint, between(random, 0.05, 0.2));
    draw.lineWidth = between(random, 0.3, 0.8);
    draw.beginPath();
    draw.moveTo(x, y);
    draw.lineTo(x + Math.cos(angle) * long, y + Math.sin(angle) * long);
    draw.stroke();
  }
}

/** A starburst sticker with a pale rim, cut out by hand: no two points alike. */
export function burst(job: Job, look: Extract<Look, { kind: "burst" }>): void {
  const tone = toneOf(job.theme, look.tone);
  const { back, width, height, scale } = job;
  const points = look.points ?? 14;
  const deep = look.deep ?? 0.2;
  const star = (grow: number): Spot[] => {
    const random = seeded(job.seed + 151);
    return Array.from({ length: points * 2 }, (_, i): Spot => {
      const angle = -Math.PI / 2 + ((i + between(random, -0.16, 0.16)) / (points * 2)) * Math.PI * 2;
      const reach = (i % 2 ? 1 - deep * between(random, 0.8, 1.15) : between(random, 0.93, 1)) * 0.5;
      return [width / 2 + Math.cos(angle) * (reach * width - 3.4 + grow), height / 2 + Math.sin(angle) * (reach * height - 3.4 + grow)];
    });
  };
  const flat = { kinds: ["flush"] as const, tear: { depth: 0, fibre: 0 }, creases: 0, age: 0.3 };
  press(back, scale, job, paper(job, { corners: star(2.6), ...flat, tint: job.theme.cream.paper, lift: 1 }));
  press(back, scale, job, paper(job, { corners: star(0), ...flat, tint: tone.paper, lift: 0, wear: 0.7, creases: 1 }), (draw) => dots(draw, width, height, clear(mix(tone.paper, "#17120f", 0.6), 0.34), 0.62, 3.4));
}
