import type { Theme, ToneName } from "../theme/theme";
import { hug, sheet, type EdgeKind, type Spot } from "./contour";
import { pin, staple, tape } from "./fixings";
import { clear, contrast, mix } from "./ink";
import { BLEED, type Job, type Look, type TapeSpot } from "./looks";
import { press, type Draw, type Sheet } from "./press";
import { ripple, seeded } from "./random";

type PartialSheet = Pick<Sheet, "corners" | "kinds" | "tint"> & Partial<Sheet>;
const ALL_TORN: readonly EdgeKind[] = ["torn"];
const FIBRE_WHITE = "#f3ede0";
const FIBRE_CREAM = "#eee4cc";

const isDark = (tint: string): boolean => contrast(tint, "#fffaf0") > 12;
const isPale = (tint: string): boolean => contrast(tint, "#fffaf0") < 1.7 && contrast(tint, "#f4e9d0") < 1.4;

function paper(job: Job, part: PartialSheet): Sheet {
  const pale = isPale(part.tint);
  return { tear: { depth: 5, fibre: pale ? 3.2 : 3.6 }, core: pale ? FIBRE_CREAM : FIBRE_WHITE, lift: 1, age: pale ? 0.85 : 0.35, creases: 1, wear: pale ? 0 : 0.5, dark: isDark(part.tint), seed: job.seed, ...part };
}

function tapes(draw: Draw, job: Job, spots: readonly TapeSpot[] | undefined): void {
  spots?.forEach((spot, i) => {
    const long = spot.long ?? 52;
    const x = spot.corner === "tl" || spot.corner === "bl" ? 6 : spot.corner === "top" ? job.width / 2 : job.width - 6;
    const y = spot.corner === "bl" || spot.corner === "br" ? job.height - 5 : 4;
    const turn = spot.turn ?? (spot.corner === "top" ? -2 : spot.corner === "tl" || spot.corner === "br" ? -42 : 42);
    tape(draw, { at: [x + (spot.dx ?? 0), y + (spot.dy ?? 0)], long, wide: Math.min(17, 9 + long / 7), turn, tint: spot.tint ? toneOf(job.theme, spot.tint).paper : undefined, seed: job.seed + i * 17, scale: job.scale });
  });
}

const toneOf = (theme: Theme, name: ToneName): { paper: string; ink: string } => theme[name];

/** Halftone shading that fades out from the lower right corner. */
export function dots(draw: Draw, width: number, height: number, tint: string, reach = 0.75, pitch = 3.7): void {
  const step = pitch * Math.SQRT1_2;
  draw.fillStyle = tint;
  draw.beginPath();
  for (let row = 0; row * step < height + pitch; row++) {
    for (let column = 0; column * pitch < width + pitch; column++) {
      const x = column * pitch + (row % 2 ? pitch / 2 : 0);
      const y = row * step;
      const share = 1 - Math.hypot((width - x) / width, (height - y) / height) / reach;
      const size = Math.sqrt(Math.max(0, share)) * pitch * 0.42;
      if (size < 0.24) continue;
      draw.moveTo(x + size, y);
      draw.arc(x, y, size, 0, Math.PI * 2);
    }
  }
  draw.fill();
}

function panel(job: Job, look: Extract<Look, { kind: "panel" }>): void {
  const flush = look.bottom !== "torn";
  const height = flush ? job.height + 16 : job.height;
  const corners: Spot[] = [[1, 3], [job.width - 2, 1], [job.width, height], [0, height]];
  press(job.back, job.scale, { width: job.width, height }, paper(job, { corners, kinds: ["torn", "torn", flush ? "flush" : "torn", "torn"], tint: job.theme.cream.paper, tear: { depth: 10, fibre: 5.4 }, lift: 1.5, age: 1, creases: 2 }));
  if (look.staples) {
    staple(job.back, [15, 15], -45, job.scale);
    staple(job.back, [job.width - 16, 14], 45, job.scale);
  }
  tapes(job.back, job, look.tape);
}

function strip(job: Job): void {
  const corners: Spot[] = [[0, -14], [job.width, -14], [job.width - 3, job.height], [2, job.height - 1]];
  press(job.back, job.scale, { width: job.width, height: job.height }, paper(job, { corners, kinds: ["flush", "torn", "torn", "torn"], tint: job.theme.cream.paper, tear: { depth: 11, fibre: 6 }, lift: 1.4, age: 0.9, creases: 1 }));
}

function scrap(job: Job, look: Extract<Look, { kind: "scrap" }>): void {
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

function label(job: Job, look: Extract<Look, { kind: "label" }>): void {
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

function snip(job: Job, look: Extract<Look, { kind: "snip" }>): void {
  const tone = toneOf(job.theme, look.tone);
  const { width, height } = job;
  const [a, b, c, d] = sheet(width, height, job.seed, 1.5) as [Spot, Spot, Spot, Spot];
  const bite = look.clip ? Math.min(12, height * 0.24) : 0;
  const corners: Spot[] = bite ? [a, [b[0] - bite, b[1]], [b[0], b[1] + bite], c, [d[0] + bite * 0.7, d[1]], [d[0], d[1] - bite * 0.7]] : [a, b, c, d];
  press(job.back, job.scale, job, paper(job, { corners, kinds: ["cut"], tint: tone.paper, tear: { depth: 1, fibre: 0 }, lift: look.lift ?? 0.9, creases: 1, wear: look.wear ?? (isPale(tone.paper) ? 0 : 0.6) }));
  tapes(job.front ?? job.back, job, look.tape);
}

/** The line to write on: a framed label seen through a window torn in the sheet above it. */
function slot(job: Job): void {
  const { back, width, height, scale, theme } = job;
  const ink = theme.cream.ink;
  back.save();
  press(back, scale, job, paper(job, { corners: [[0, 0], [width, 0], [width, height], [0, height]], kinds: ["flush"], tint: ink, tear: { depth: 0, fibre: 0 }, lift: 0, age: 0, creases: 0, wear: 0.35, dark: true }));
  const frame = 4;
  const wobble = seeded(job.seed + 91);
  const slip = (): number => (wobble() - 0.5) * 0.9;
  const inner = new Path2D();
  inner.moveTo(frame + slip(), frame + slip());
  inner.lineTo(width - frame + slip(), frame + slip());
  inner.lineTo(width - frame + slip(), height - frame + slip());
  inner.lineTo(frame + slip(), height - frame + slip());
  inner.closePath();
  back.fillStyle = mix(theme.cream.paper, "#ffffff", 0.35);
  back.fill(inner);
  back.save();
  back.clip(inner);
  back.shadowColor = "rgba(20,10,4,.5)";
  back.shadowBlur = 3 * scale;
  back.shadowOffsetX = 0.8 * scale;
  back.shadowOffsetY = 1.6 * scale;
  back.lineWidth = 2;
  back.strokeStyle = ink;
  back.stroke(inner);
  back.restore();
  back.restore();
  lip(job, "top");
  lip(job, "bottom");
}

/** The torn edge of the sheet above, hanging over the frame. It melts into the panel around it. */
function lip(job: Job, side: "top" | "bottom"): void {
  const { back, width, height, scale, theme } = job;
  const reach = 9;
  const top = side === "top";
  const layer = document.createElement("canvas");
  layer.width = back.canvas.width;
  layer.height = back.canvas.height;
  const draw = layer.getContext("2d");
  if (!draw) return;
  draw.setTransform(back.getTransform());
  const from = -7;
  const to = width + 7;
  const corners: Spot[] = top ? [[from, -reach], [to, -reach], [to, 5.5], [from, 5.5]] : [[from, height - 5.5], [to, height - 5.5], [to, height + reach], [from, height + reach]];
  const kinds: EdgeKind[] = top ? ["flush", "flush", "torn", "flush"] : ["torn", "flush", "flush", "flush"];
  press(draw, scale, job, paper(job, { corners, kinds, tint: theme.cream.paper, tear: { depth: 8, fibre: 3.2 }, lift: 0.8, age: 0, creases: 0, seed: job.seed + (top ? 31 : 67) }));
  // Rub out the outer side of the lip so that no straight edge shows on the sheet.
  draw.globalCompositeOperation = "destination-in";
  const fade = draw.createLinearGradient(0, top ? -reach : height + reach, 0, top ? -1 : height + 1);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(0.25, "rgba(0,0,0,0)");
  fade.addColorStop(1, "rgba(0,0,0,1)");
  draw.fillStyle = fade;
  draw.fillRect(-BLEED, -BLEED, width + BLEED * 2, height + BLEED * 2);
  const ends = draw.createLinearGradient(from, 0, to, 0);
  const soft = 9 / (to - from);
  ends.addColorStop(0, "rgba(0,0,0,0)");
  ends.addColorStop(soft, "rgba(0,0,0,1)");
  ends.addColorStop(1 - soft, "rgba(0,0,0,1)");
  ends.addColorStop(1, "rgba(0,0,0,0)");
  draw.fillStyle = ends;
  draw.fillRect(-BLEED, -BLEED, width + BLEED * 2, height + BLEED * 2);
  back.save();
  back.setTransform(1, 0, 0, 1, 0, 0);
  back.drawImage(layer, 0, 0);
  back.restore();
}

function page(job: Job, look: Extract<Look, { kind: "page" }>): void {
  const tone = toneOf(job.theme, look.tone);
  const torn = look.torn ?? "left";
  const kinds: EdgeKind[] = (["top", "right", "bottom", "left"] as const).map((side) => (side === torn ? "torn" : "cut"));
  press(job.back, job.scale, job, paper(job, { corners: sheet(job.width, job.height, job.seed, 1), kinds, tint: tone.paper, tear: { depth: 8, fibre: 5 }, lift: 2, age: 0.9, creases: 2 }));
  if (look.staples) { staple(job.back, [12, job.height * 0.3], 90, job.scale); staple(job.back, [12, job.height * 0.7], 90, job.scale); }
  tapes(job.front ?? job.back, job, look.tape);
}

export function paint(job: Job, look: Look): void {
  switch (look.kind) {
    case "panel": return panel(job, look);
    case "strip": return strip(job);
    case "scrap": return scrap(job, look);
    case "label": return label(job, look);
    case "snip": return snip(job, look);
    case "slot": return slot(job);
    case "page": return page(job, look);
  }
}
