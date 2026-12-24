import { clear, mix } from "./ink";
import { between, ripple, seeded } from "./random";
import type { Draw } from "./press";
import type { Spot } from "./contour";

/** Things that hold paper up. Each is drawn around its own middle. */
export interface TapeOptions { at: Spot; long: number; wide?: number; turn: number; tint?: string; seed: number; scale: number }

const MASKING = "#cdb98f";

/** Translucent masking tape: bitten-off ends, streaks along its length, a wrinkle or two. */
export function tape(draw: Draw, { at, long, wide = 17, turn, tint, seed, scale }: TapeOptions): void {
  const random = seeded(seed + 7);
  const side = ripple(seed + 3);
  const half = long / 2;
  const tall = wide / 2;
  const shape = new Path2D();
  const teeth = Math.max(5, Math.round(wide / 2.1));
  shape.moveTo(-half, -tall);
  for (let x = -half + 6; x < half; x += 6) shape.lineTo(x, -tall + side(x / 19) * 0.35);
  for (let i = 0; i <= teeth; i++) shape.lineTo(half + (i % 2 ? 1 : -0.9) * between(random, 0.5, 1.3), -tall + (i / teeth) * wide);
  for (let x = half - 6; x > -half; x -= 6) shape.lineTo(x, tall + side(x / 17 + 40) * 0.35);
  for (let i = 0; i <= teeth; i++) shape.lineTo(-half + (i % 2 ? 1 : -0.9) * between(random, 0.5, 1.3), tall - (i / teeth) * wide);
  shape.closePath();
  const paper = tint ? mix(tint, "#f1e6cc", 0.22) : MASKING;
  draw.save();
  draw.translate(at[0], at[1]);
  draw.rotate((turn * Math.PI) / 180);
  draw.save();
  draw.shadowColor = "rgba(14,8,3,.34)";
  draw.shadowBlur = 2.6 * scale;
  draw.shadowOffsetX = 0.6 * scale;
  draw.shadowOffsetY = 1 * scale;
  draw.fillStyle = clear(paper, tint ? 0.8 : 0.56);
  draw.fill(shape);
  draw.restore();
  draw.clip(shape);
  for (let i = 0; i < 8; i++) {
    const y = between(random, -tall, tall);
    draw.strokeStyle = random() < 0.62 ? `rgba(255,251,238,${between(random, 0.04, 0.1)})` : `rgba(92,66,30,${between(random, 0.02, 0.06)})`;
    draw.lineWidth = between(random, 1, 4.5);
    draw.beginPath();
    for (let x = -half; x <= half; x += 5) draw.lineTo(x, y + side(x / 31 + i * 9) * 1.1);
    draw.stroke();
  }
  for (let i = 0; i < 1 + Math.floor(long / 60); i++) {
    const x = between(random, -half * 0.75, half * 0.75);
    const lean = between(random, -9, 9);
    draw.beginPath();
    draw.moveTo(x, -tall);
    draw.lineTo(x + between(random, 1.6, 4), -tall);
    draw.lineTo(x + lean + between(random, 0.2, 1.6), tall);
    draw.lineTo(x + lean, tall);
    draw.closePath();
    draw.fillStyle = "rgba(255,252,242,.26)";
    draw.fill();
    draw.strokeStyle = "rgba(84,58,24,.2)";
    draw.lineWidth = 0.5;
    draw.beginPath();
    draw.moveTo(x, -tall);
    draw.lineTo(x + lean, tall);
    draw.stroke();
  }
  draw.strokeStyle = "rgba(255,252,240,.4)";
  draw.lineWidth = 1;
  draw.beginPath();
  draw.moveTo(-half, -tall + 0.4);
  draw.lineTo(half, -tall + 0.4);
  draw.stroke();
  draw.strokeStyle = "rgba(70,46,16,.2)";
  draw.beginPath();
  draw.moveTo(-half, tall - 0.4);
  draw.lineTo(half, tall - 0.4);
  draw.stroke();
  draw.restore();
}

/** A bent wire. Both ends go into the paper. */
export function staple(draw: Draw, at: Spot, turn: number, scale: number, long = 21): void {
  const half = long / 2;
  draw.save();
  draw.translate(at[0], at[1]);
  draw.rotate((turn * Math.PI) / 180);
  draw.lineCap = "round";
  for (const end of [-half, half]) {
    draw.fillStyle = "rgba(24,14,6,.5)";
    draw.beginPath();
    draw.ellipse(end + 0.3, 0.6, 1.5, 1.2, 0, 0, Math.PI * 2);
    draw.fill();
  }
  const wire = (): void => { draw.beginPath(); draw.moveTo(-half, 0); draw.lineTo(-half + 2, -0.5); draw.lineTo(half - 2, -0.5); draw.lineTo(half, 0); draw.stroke(); };
  draw.save();
  draw.shadowColor = "rgba(14,8,3,.6)";
  draw.shadowBlur = 1.6 * scale;
  draw.shadowOffsetX = 0.7 * scale;
  draw.shadowOffsetY = 1.3 * scale;
  draw.strokeStyle = "#67635c";
  draw.lineWidth = 1.9;
  wire();
  draw.restore();
  draw.translate(0, -0.35);
  draw.strokeStyle = "#a9a49a";
  draw.lineWidth = 0.95;
  wire();
  draw.translate(0, -0.2);
  draw.strokeStyle = "rgba(240,236,226,.85)";
  draw.lineWidth = 0.4;
  draw.setLineDash([long * 0.3, long * 0.12, long * 0.22, long]);
  wire();
  draw.restore();
}

/** A flat-headed push pin, matte. */
export function pin(draw: Draw, at: Spot, tint: string, scale: number, size = 5.4): void {
  draw.save();
  draw.translate(at[0], at[1]);
  draw.save();
  draw.shadowColor = "rgba(14,8,3,.55)";
  draw.shadowBlur = 3.4 * scale;
  draw.shadowOffsetX = 1.7 * scale;
  draw.shadowOffsetY = 2.7 * scale;
  draw.fillStyle = mix(tint, "#17120f", 0.24);
  draw.beginPath();
  draw.arc(0, 0, size, 0, Math.PI * 2);
  draw.fill();
  draw.restore();
  draw.fillStyle = tint;
  draw.beginPath();
  draw.arc(-0.5, -0.6, size * 0.84, 0, Math.PI * 2);
  draw.fill();
  draw.fillStyle = mix(tint, "#17120f", 0.14);
  draw.beginPath();
  draw.arc(-0.3, -0.3, size * 0.47, 0, Math.PI * 2);
  draw.fill();
  draw.strokeStyle = clear(mix(tint, "#fffaf0", 0.65), 0.9);
  draw.lineWidth = size * 0.17;
  draw.beginPath();
  draw.arc(-0.5, -0.6, size * 0.62, Math.PI * 1.05, Math.PI * 1.55);
  draw.stroke();
  draw.restore();
}
