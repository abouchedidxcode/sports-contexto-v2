import { sheet, type EdgeKind, type Spot } from "../contour";
import { empty } from "../empty";
import { staple } from "../fixings";
import { mix } from "../ink";
import { BLEED, type Job, type Look } from "../looks";
import { press } from "../press";
import { seeded } from "../random";
import { paper, tapes, toneOf } from "./common";

/** The big sheets: the panel the game is played on, the strip, whole pages, and the line to write on. */
export function panel(job: Job, look: Extract<Look, { kind: "panel" }>): void {
  const flush = look.bottom !== "torn";
  const height = flush ? job.height + 16 : job.height;
  const corners: Spot[] = [[1, 3], [job.width - 2, 1], [job.width, height], [0, height]];
  press(job.back, job.scale, { width: job.width, height }, paper(job, { corners, kinds: ["torn", "torn", flush ? "flush" : "torn", "torn"], tint: toneOf(job.theme, look.tone ?? "cream").paper, tear: { depth: 10, fibre: 5.4 }, lift: 1.5, age: 1, creases: 2 }));
  if (look.staples) {
    staple(job.back, [15, 15], -45, job.scale);
    staple(job.back, [job.width - 16, 14], 45, job.scale);
  }
  tapes(job.back, job, look.tape);
}

export function strip(job: Job, look: Extract<Look, { kind: "strip" }>): void {
  const { width, height } = job;
  const tint = toneOf(job.theme, look.tone ?? "cream").paper;
  const top = look.from !== "right";
  const corners: Spot[] = top ? [[0, -14], [width, -14], [width - 3, height], [2, height - 1]] : [[1, 2], [width + 16, 0], [width + 16, height], [3, height - 2]];
  const kinds: EdgeKind[] = top ? ["flush", "torn", "torn", "torn"] : ["torn", "flush", "torn", "torn"];
  press(job.back, job.scale, { width, height }, paper(job, { corners, kinds, tint, tear: { depth: top ? 11 : 9, fibre: 6 }, lift: 1.4, age: 0.9, creases: top ? 1 : 3 }));
}

/** The line to write on: a framed label seen through a window torn in the sheet above it. */
export function slot(job: Job): void {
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
  empty(layer);
}

export function page(job: Job, look: Extract<Look, { kind: "page" }>): void {
  const tone = toneOf(job.theme, look.tone);
  const torn = look.torn ?? "left";
  const kinds: EdgeKind[] = (["top", "right", "bottom", "left"] as const).map((side) => (side === torn ? "torn" : "cut"));
  press(job.back, job.scale, job, paper(job, { corners: sheet(job.width, job.height, job.seed, 1), kinds, tint: tone.paper, tear: { depth: 8, fibre: 5 }, lift: 2, age: 0.9, creases: 2 }));
  if (look.staples) { staple(job.back, [12, job.height * 0.3], 90, job.scale); staple(job.back, [12, job.height * 0.7], 90, job.scale); }
  tapes(job.front ?? job.back, job, look.tape);
}
