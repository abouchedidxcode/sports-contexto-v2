import { Group } from "three";
import type { Piece, Point, StageContext } from "../../contract";
import { drawn } from "./board";

/** One half of a pair of scissors, rivet at the origin, tip at (0, 1), y up. The other half is its mirror image. */
const HALF: readonly Point[] = [
  [0, 1], [0.05, 0.88], [0.085, 0.62], [0.095, 0.28], [0.09, 0.02], [0.055, -0.13], [0.0, -0.2], [-0.02, -0.28],
  [-0.005, -0.4], [-0.02, -0.54], [-0.075, -0.66], [-0.16, -0.72], [-0.25, -0.69], [-0.31, -0.6], [-0.325, -0.47], [-0.29, -0.34], [-0.21, -0.25], [-0.12, -0.2],
  [-0.07, -0.1], [-0.06, 0.06], [-0.035, 0.5],
];
const HOLE: readonly Point[] = [[-0.16, -0.3], [-0.23, -0.36], [-0.255, -0.47], [-0.235, -0.57], [-0.17, -0.62], [-0.105, -0.59], [-0.075, -0.51], [-0.075, -0.4], [-0.11, -0.32]];
const LEFT = -0.36;
const WIDTH = 0.5;
const TOP = 1.03;
const TALL = 1.8;
const PIXELS = 300;
/** From rivet to tip on the court. */
const LENGTH = 0.78;

const mirror = (ring: readonly Point[], side: 1 | -1): Point[] => ring.map(([x, y]): Point => [x * side, y]);

function paint(pen: CanvasRenderingContext2D, side: 1 | -1, handle: string, onTop: boolean): void {
  const left = side === 1 ? LEFT : -LEFT - WIDTH;
  const at = ([x, y]: Point): Point => [(x - left) * PIXELS, (TOP - y) * PIXELS];
  const trace = (ring: readonly Point[]): void => {
    ring.forEach((point, i) => { const [x, y] = at(point); if (i === 0) pen.moveTo(x, y); else pen.lineTo(x, y); });
    pen.closePath();
  };
  pen.fillStyle = "#e2dbcb";
  pen.fillRect(0, 0, WIDTH * PIXELS, TALL * PIXELS);
  pen.fillStyle = handle;
  pen.fillRect(0, at([0, -0.12])[1], WIDTH * PIXELS, TALL * PIXELS);
  /* The ground edge of the blade, and hatching on the side away from the light. */
  pen.strokeStyle = "#17120f";
  pen.lineWidth = 3;
  pen.beginPath(); pen.moveTo(...at([side * 0.02, 0.9])); pen.lineTo(...at([side * 0.03, 0.12])); pen.stroke();
  pen.lineWidth = 2.4;
  for (let i = 0; i < 17; i++) { const y = 0.7 - i * 0.045; pen.beginPath(); pen.moveTo(...at([side * 0.05, y])); pen.lineTo(...at([side * 0.1, y + 0.035])); pen.stroke(); }
  pen.lineWidth = 7;
  pen.beginPath(); trace(mirror(HALF, side)); pen.stroke();
  pen.beginPath(); trace(mirror(HOLE, side)); pen.stroke();
  if (!onTop) return;
  const [x, y] = at([0, 0]);
  pen.fillStyle = "#f4e9d0";
  pen.beginPath(); pen.arc(x, y, 13, 0, Math.PI * 2); pen.fill();
  pen.lineWidth = 5;
  pen.stroke();
}

export interface Scissors {
  readonly object: Group;
  /** 0 closed, 1 wide open. */
  open(share: number): void;
  dispose(): void;
}

/** Paper scissors that really open and close, because the two halves turn on the rivet. The tips point along +y. */
export function createScissors(stage: StageContext): Scissors {
  const object = new Group();
  const halves = ([1, -1] as const).map((side) => {
    const picture = drawn(WIDTH * PIXELS, TALL * PIXELS, "scissors", (pen) => paint(pen, side, stage.palette.spot2, side === 1), true);
    const left = side === 1 ? LEFT : -LEFT - WIDTH;
    const fraction = ([x, y]: Point): Point => [(x - left) / WIDTH, (TOP - y) / TALL];
    const piece: Piece = stage.paper.piece({
      shape: { aspect: WIDTH / TALL, outline: mirror(HALF, side).map(fraction), holes: [mirror(HOLE, side).map(fraction)] },
      height: TALL * LENGTH, origin: fraction([0, 0]), thickness: 0.02, print: { photo: picture },
    });
    piece.object.position.z = side * 0.014;
    object.add(piece.object);
    return { side, piece, picture };
  });
  return {
    object,
    open(share) { for (const { side, piece } of halves) piece.object.rotation.z = side * 0.34 * share; },
    dispose() { for (const { piece, picture } of halves) { piece.dispose(); picture?.dispose(); } object.removeFromParent(); },
  };
}
