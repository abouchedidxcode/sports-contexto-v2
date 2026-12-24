import type { Texture } from "three";
import type { Piece, Point, Quat, StageContext, TearPart } from "../contract";
import { BALL_RADIUS } from "../moves";
import { drawn } from "./cut/board";

/** Cream left around the ball by the scissors, as a share of its radius. */
const BORDER = 0.13;
const PIXELS = 256;
const CORNERS = 26;
/** Room around the drawing, so the scissors never cut into it. */
const WHOLE = 1 + BORDER + 0.02;

const ring: readonly Point[] = Array.from({ length: CORNERS }, (_, i): Point => {
  const angle = (i / CORNERS) * Math.PI * 2;
  /* Cut by hand: a circle made of short straight snips. */
  const far = ((1 + BORDER * (i % 3 === 1 ? 0.72 : 1)) / WHOLE) * 0.5;
  return [0.5 + Math.cos(angle) * far, 0.5 + Math.sin(angle) * far];
});
const SHAPE = { aspect: 1, outline: ring } as const;

function draw(pen: CanvasRenderingContext2D): void {
  const [middle, radius] = [PIXELS / 2, PIXELS / 2 / WHOLE];
  const circle = (): void => { pen.beginPath(); pen.arc(middle, middle, radius, 0, Math.PI * 2); };
  pen.save();
  circle();
  pen.clip();
  pen.fillStyle = "#e9692c";
  pen.fillRect(0, 0, PIXELS, PIXELS);
  /* Shade as print dots, bigger towards the lower right, and a few pebbles in the light. */
  pen.fillStyle = "#17120f";
  const pitch = 8.4;
  for (let row = -2; row < PIXELS / pitch + 2; row++) for (let column = -2; column < PIXELS / pitch + 2; column++) {
    const [x, y] = [(column + (row % 2) * 0.5) * pitch, row * pitch * 0.87];
    const shade = ((x - middle) * 0.62 + (y - middle) * 0.78) / radius;
    const size = shade > 0.12 ? Math.min((shade - 0.12) * 4.6, 3.6) : 0.55;
    pen.beginPath(); pen.arc(x, y, size, 0, Math.PI * 2); pen.fill();
  }
  pen.strokeStyle = "#17120f";
  pen.lineWidth = 6.5;
  const [r, m] = [radius, middle];
  pen.beginPath(); pen.moveTo(m - r, m + r * 0.1); pen.quadraticCurveTo(m, m - r * 0.16, m + r, m + r * 0.08); pen.stroke();
  pen.beginPath(); pen.moveTo(m - r * 0.08, m - r); pen.quadraticCurveTo(m + r * 0.14, m, m - r * 0.06, m + r); pen.stroke();
  for (const side of [-1, 1]) { pen.beginPath(); pen.moveTo(m + side * r * 0.7, m - r * 0.86); pen.quadraticCurveTo(m + side * r * 0.24, m, m + side * r * 0.74, m + r * 0.82); pen.stroke(); }
  pen.restore();
  circle();
  pen.lineWidth = 8;
  pen.strokeStyle = "#17120f";
  pen.stroke();
}

const SIZE = BALL_RADIUS * 2 * WHOLE;
/** The scissor cut around a ball, in court units around its middle. */
export const BALL_RING: readonly Point[] = ring.map(([x, y]): Point => [(x - 0.5) * SIZE, (0.5 - y) * SIZE]);
/** The same cut for black paper that lies on a ball. */
export const BALL_CUT: Pick<TearPart, "shape" | "height" | "origin"> = { shape: SHAPE, height: SIZE, origin: [0.5, 0.5] };

/** Every paper ball on the stage. All of them are the same drawing, turned in the hand. */
class BallBag {
  readonly picture: Texture | null = drawn(PIXELS, PIXELS, "paper ball", draw, true);
  readonly #spare: Piece[] = [];
  constructor(private readonly stage: StageContext) {}

  take(): Piece {
    const known = this.#spare.pop();
    if (known) { known.object.visible = true; known.print({ loud: 0, lift: 0 }); return known; }
    return this.stage.paper.piece({ ...BALL_CUT, thickness: 0.03, dots: 0.02, print: { photo: this.picture, news: 0 } });
  }
  give(ball: Piece): void { ball.object.removeFromParent(); this.#spare.push(ball); }
  dispose(): void { for (const ball of this.#spare.splice(0)) ball.dispose(); this.picture?.dispose(); }
}

const bags = new WeakMap<StageContext, BallBag>();
export function ballsOf(stage: StageContext): BallBag {
  let bag = bags.get(stage);
  if (!bag) { bag = new BallBag(stage); bags.set(stage, bag); }
  return bag;
}

/** How far the drawing is turned, for a ball that is turned like this in space. */
export const spinOf = ([x, y, z, w]: Quat): number => Math.atan2(2 * (x * y + w * z), 1 - 2 * (y * y + z * z));
