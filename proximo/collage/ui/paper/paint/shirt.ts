import { layOut } from "@/components/arcade/jerseyLettering";
import { drawInk } from "../../../draw";
import type { Spot } from "../contour";
import { clear, contrast, mix } from "../ink";
import type { Job, Look } from "../looks";
import { press, type Draw } from "../press";
import { between, seeded } from "../random";
import { dots, paper } from "./common";

/** Every shirt is drawn on this grid and printed at the size of its box. */
export const SHIRT = { wide: 64, tall: 72 } as const;
const INK = "#17120f";
const PALE = "#fffaf0";

/** The cloth: two straps, a round neck, deep armholes, and a hem that hangs a little lower in the middle. */
const CLOTH = "M17.4 5.2L25.6 4.4Q27 15.6 32 15.8Q37 15.6 38.4 4.4L46.6 5.2Q46.2 18.6 57 22.6L55.8 66.2Q32 69.4 8.2 66.2L7 22.6Q17.8 18.6 17.4 5.2Z";
const NECK = "M25.6 4.4Q27 15.6 32 15.8Q37 15.6 38.4 4.4";
const ARMS = "M17.4 5.2Q17.8 18.6 7 22.6M46.6 5.2Q46.2 18.6 57 22.6";
/** Panels down both sides, the way uniforms were cut. */
const SIDES = "M6 21L13.4 20.6L12.8 69H6ZM50.6 20.6L58 21V69H51.2Z";
/** Where the scissors went: a few straight snips around the cloth, never into every corner of it. */
const CARD: readonly Spot[] = [[12.6, 2.4], [28.2, .4], [32.4, 8.2], [36, .2], [51, 1.8], [52.4, 12.6], [61.6, 18.4], [60.8, 69.4], [46, 72.4], [19, 71.8], [3.4, 70.2], [2.2, 19], [11.4, 13.4]];

const STROKES = [
  { points: [[17.2, 5.4], [17, 12], [13.6, 18.6], [7, 22.6]] }, { points: [[7, 22.4], [7.7, 44], [8.2, 66.2]] }, { points: [[8, 66], [20, 68.4], [32, 68.9], [44, 68.4], [56, 66]] },
  { points: [[56, 66.4], [56.4, 44], [57, 22.4]] }, { points: [[57, 22.6], [50.4, 18.6], [47, 12], [46.8, 5.2]] }, { points: [[46.8, 5.2], [38.2, 4.4]] },
  { points: [[38.4, 4.2], [36.9, 13], [32, 15.9], [27.1, 13], [25.6, 4.2]] }, { points: [[25.8, 4.4], [17.2, 5.2]] },
] as const;
/** Two pulls in the cloth, only where a shirt is large enough to show them. */
const FOLDS = [{ points: [[15, 58], [21, 54.6], [25, 49]] }, { points: [[50, 34], [45.4, 38.6], [43.6, 45]] }] as const;

const outlines = new Map<string, Path2D>();
/** A brush went around it once. Four hands are enough for a page full of shirts. */
function outline(width: number, folds: boolean, seed: number): Path2D {
  const key = `${width.toFixed(1)} ${folds} ${seed % 4}`;
  const known = outlines.get(key);
  if (known) return known;
  const made = new Path2D(drawInk([...STROKES], { width, nib: "brush", shake: 0.8, dry: 0.1, seed: `shirt ${key}` }).path);
  if (folds) made.addPath(new Path2D(drawInk([...FOLDS], { width: width * 0.62, nib: "brush", shake: 0.8, dry: 0.3, seed: `folds ${key}` }).path));
  outlines.set(key, made);
  return made;
}

/** Ink for the letters: the trim if it can be read on the cloth, else the piping, else plain black or white. */
export function letterInk(body: string, trim: string, piping: string): string {
  if (contrast(trim, body) >= 3) return trim;
  if (contrast(piping, body) >= 3) return piping;
  return contrast(PALE, body) >= contrast(INK, body) ? PALE : INK;
}

function letters(draw: Draw, label: string, ink: string, rim: string | null): void {
  const { glyphs, width } = layOut(label);
  if (glyphs.length === 0) return;
  const tall = label.length > 2 ? 1.86 : 2.3;
  const wide = Math.min(tall * 1.16, 41 / Math.max(width, 1));
  draw.save();
  draw.translate(32, 41.6);
  draw.rotate(-0.045);
  draw.scale(wide, tall);
  draw.translate(-width / 2, -5);
  const word = new Path2D();
  for (const glyph of glyphs) word.addPath(new Path2D(glyph.d), new DOMMatrix().translate(glyph.x, 0));
  if (rim) { draw.strokeStyle = rim; draw.lineWidth = 1.5; draw.lineJoin = "round"; draw.stroke(word); }
  draw.fillStyle = ink;
  draw.fill(word, "evenodd");
  draw.restore();
}

/** A shirt cut from a magazine: flat colour a little off its black line, printed shade on the side away from the light, a brush line that swells and thins. */
export function shirt(job: Job, look: Extract<Look, { kind: "shirt" }>): void {
  const { back, width, height, scale, seed } = job;
  const [across, down] = [width / SHIRT.wide, height / SHIRT.tall];
  const random = seeded(seed + 307);
  const corners = CARD.map(([x, y]): Spot => [(x + between(random, -0.9, 0.9)) * across, (y + between(random, -0.8, 0.8)) * down]);
  const card = paper(job, { corners, kinds: ["cut"], tint: job.theme.cream.paper, tear: { depth: 0, fibre: 0 }, lift: 0.8, creases: 1, wear: 0.22, age: 0.5 });
  press(back, scale, job, card, (draw) => {
    const cloth = new Path2D(CLOTH);
    const ink = letterInk(look.body, look.trim, look.piping);
    draw.save();
    draw.scale(across, down);
    draw.save();
    draw.translate(between(random, 0.5, 1.1), between(random, 0.3, 0.9));
    draw.fillStyle = look.body;
    draw.fill(cloth);
    draw.clip(cloth);
    draw.fillStyle = look.piping;
    draw.fill(new Path2D(SIDES));
    draw.save();
    draw.scale(1 / across, 1 / down);
    dots(draw, width * 0.94, height * 1.02, clear(mix(look.body, INK, 0.66), 0.62), 0.86, Math.min(3.4, 1.9 + width / 34));
    draw.restore();
    draw.strokeStyle = look.trim;
    draw.lineWidth = 6.4;
    draw.stroke(new Path2D(`${NECK}${ARMS}`));
    draw.restore();
    letters(draw, look.label, ink, contrast(look.piping, ink) >= 1.6 && look.piping !== look.body ? look.piping : null);
    draw.fillStyle = INK;
    draw.fill(outline(Math.max(2.1, 1.35 / across), width >= 44, seed));
    draw.restore();
  });
}
