import { Group, type Texture } from "three";
import type { Piece, Point, StageContext } from "../../contract";
import { drawn } from "../cut/board";
import { TUNING } from "../tuning";
import { Wobble } from "../wobble";

/** The question mark in a box of 1 by 1.5, y down: a hook, a stem and a dot, all cut out as one sticker. */
const [WIDE, TALL] = [1, 1.5];
const PIXELS = 190;
const CUT: readonly Point[] = [
  [0.02, 0.44], [0.05, 0.27], [0.15, 0.12], [0.31, 0.03], [0.5, 0], [0.7, 0.03], [0.86, 0.13], [0.96, 0.29], [0.985, 0.46], [0.94, 0.64], [0.83, 0.79], [0.735, 0.88],
  [0.72, 1.0], [0.745, 1.2], [0.72, 1.36], [0.6, 1.47], [0.42, 1.475], [0.29, 1.37], [0.255, 1.21], [0.285, 1.03], [0.275, 0.84], [0.3, 0.69], [0.29, 0.61], [0.1, 0.6],
];

/** Black with the sign left in cream, so it reads across the whole court on black paper too. */
function draw(pen: CanvasRenderingContext2D): void {
  const at = (value: number): number => value * PIXELS;
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, at(WIDE), at(TALL));
  pen.strokeStyle = "#fff";
  pen.fillStyle = "#fff";
  pen.lineCap = "butt";
  pen.lineJoin = "round";
  pen.lineWidth = at(0.235);
  pen.beginPath();
  pen.moveTo(at(0.215), at(0.49));
  pen.bezierCurveTo(at(0.2), at(0.08), at(0.79), at(0.08), at(0.78), at(0.455));
  pen.bezierCurveTo(at(0.775), at(0.68), at(0.505), at(0.665), at(0.505), at(0.97));
  pen.stroke();
  pen.beginPath();
  pen.moveTo(at(0.375), at(1.1)); pen.lineTo(at(0.635), at(1.085)); pen.lineTo(at(0.645), at(1.335)); pen.lineTo(at(0.37), at(1.345));
  pen.fill();
}

/** The big paper "?" on the chest of the mystery player. It hangs from a strip of tape, so it swings when its wearer moves. */
export class QuestionMark {
  readonly object = new Group();
  readonly #ink: Texture | null = drawn(WIDE * PIXELS, TALL * PIXELS, "question mark", draw);
  readonly #paper: Piece;
  readonly #tape: Piece;
  readonly #swing = new Wobble(TUNING.mark.beats, TUNING.mark.damping);

  constructor(stage: StageContext) {
    const height = TUNING.mark.height;
    this.#paper = stage.paper.piece({
      shape: { aspect: WIDE / TALL, outline: CUT.map(([x, y]): Point => [x / WIDE, y / TALL]) }, height, origin: [0.5, 0.06], thickness: 0.03, print: { ink: this.#ink },
    });
    this.#tape = stage.paper.tape(0.3, { width: 0.12 });
    this.#tape.object.position.set(0.02, -height * 0.035, 0.03);
    this.#tape.object.rotation.z = 0.2;
    this.object.add(this.#paper.object, this.#tape.object);
  }

  /** Middle of the chest on the card, and how far the body leans there. */
  place(x: number, y: number, lean: number): void {
    this.object.position.set(x, y + TUNING.mark.height * 0.42, TUNING.mark.depth);
    this.#lean = lean;
    this.#hang();
  }
  #lean = 0;
  #hang(): void { this.object.rotation.z = -this.#lean * 0.5 + this.#swing.at; }

  knock(speed: number): void { this.#swing.kick(speed); }
  step(seconds: number): boolean { this.#swing.step(seconds); this.#hang(); return !this.#swing.resting; }
  dispose(): void { this.#paper.dispose(); this.#tape.dispose(); this.#ink?.dispose(); this.object.removeFromParent(); }
}
