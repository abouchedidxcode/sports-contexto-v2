import { Group, Quaternion, Vector3 } from "three";
import type { Figure, FigurePicture, Piece, Point, Print, Rig, StageContext, Tear, TearOptions, TearPart } from "../contract";
import { BALL_CUT, BALL_RING, ballsOf, spinOf } from "./ball";
import type { Ring } from "./cut/sides";
import { curled, type Place } from "./curl";
import { faced } from "./facing";
import type { Head } from "./heads";
import type { Person } from "./people";
import { skinFor } from "./skin";
import { TUNING } from "./tuning";
import { Wobble } from "./wobble";

const turned = new Quaternion();
const up = new Vector3();
const ahead = new Vector3();

/** What everybody in the crowd of guesses is printed in, and what a solved player is printed in. */
export const NEWSPRINT = { news: 1, lift: 0 } as const;
export const COLOUR = { news: 0, lift: 0 } as const;

export interface CutoutOptions {
  detail?: "hero" | "court" | "small";
  print?: Partial<Print>;
  /** Made to be shown in full colour. Skin is mixed a little differently for it than for newsprint. */
  colour?: boolean;
}

/**
 * One player made of paper: a body that is drawn again for every held pose, a photo head on a pin, and a tag. `object` is the place on
 * the floor under the hips. `card` is the whole cut-out, to be leaned, tipped and thrown.
 */
export class Cutout {
  readonly object = new Group();
  readonly card = new Group();
  readonly #neck = new Group();
  readonly #figure: Figure;
  readonly #roll = new Wobble(TUNING.neck.beats, TUNING.neck.damping);
  readonly #nod = new Wobble(TUNING.neck.beats * 1.15, TUNING.neck.damping);
  readonly #spring = new Wobble(TUNING.card.beats, TUNING.card.damping);
  #picture: FigurePicture | null = null;
  #body: Piece | null = null;
  #head: Piece | null = null;
  #headIs: Head | null = null;
  #print: Partial<Print>;
  #glance = 0;
  #pose = { roll: 0, nod: 0, yaw: 0 };
  readonly #curl = { across: 0, along: 0, width: 1, height: 1, originX: 0.5 };
  readonly #throat = { x: 0, y: 0, turn: 0 };
  readonly #place: Place = { x: 0, y: 0, z: 0, lean: 0 };
  readonly #ballAt = { x: 0, y: 0, z: 0 };
  #ball: Piece | null = null;
  #faced: Rig | undefined;
  #shown: Rig | undefined;
  #gone = false;
  /** Which way the chest points, radians, plus is the right side of the picture. Counts from the next drawing on. The face always looks at us. */
  facing = 0;

  constructor(readonly stage: StageContext, readonly person: Person, options: CutoutOptions = {}) {
    const paint = { ...person.paint, skin: skinFor(person.paint.skin, options.colour ? "colour" : "news") };
    this.#figure = stage.figures.figure(person.look, person.bones, paint, options.detail ?? "court");
    this.#print = { ...(options.colour ? COLOUR : NEWSPRINT), ...options.print };
    this.object.add(this.card);
    this.card.add(this.#neck);
  }

  get picture(): FigurePicture | null { return this.#picture; }
  /** The pose as it was printed, turned the way the body faces. */
  get shown(): Rig | undefined { return this.#shown; }
  get head(): Head | null { return this.#headIs; }
  get gone(): boolean { return this.#gone; }
  /** The chin on the card, in court units. */
  get chin(): Point {
    const reach = (this.#headIs?.reach ?? 0.1) * TUNING.headSize;
    return [this.#throat.x + Math.sin(this.#throat.turn) * reach, this.#throat.y + Math.cos(this.#throat.turn) * reach];
  }
  /** The lowest edge of the cut below the floor point (or above it, for somebody in the air), so a cut-out can be stood on its own edge. */
  get sole(): number {
    if (!this.#picture) return 0;
    let lowest = 0;
    for (const [, y] of this.#picture.shape.outline) lowest = Math.max(lowest, y);
    return (this.#picture.origin[1] - lowest) * this.#picture.height;
  }

  /** Stands the card on the lowest edge of its cut, so nobody sinks into the floor or floats above it. */
  stand(): void { this.card.position.y = -this.sole * Math.cos(this.card.rotation.x) - 0.012; }

  /** The scissor cuts of body and head as they lie on the card, in court units. */
  rings(): Ring[] {
    const rings: Ring[] = [];
    const picture = this.#picture;
    if (picture) rings.push(picture.shape.outline.map(([x, y]): Point => [(x - picture.origin[0]) * picture.width, (picture.origin[1] - y) * picture.height]));
    const head = this.#headIs;
    if (head) {
      const height = head.height * TUNING.headSize;
      const [sin, cos] = [Math.sin(this.#neck.rotation.z), Math.cos(this.#neck.rotation.z)];
      rings.push(head.shape.outline.map(([x, y]): Point => {
        const [across, along] = [(x - head.pin[0]) * height * head.shape.aspect, (head.pin[1] - y) * height];
        return [this.#neck.position.x + across * cos - along * sin, this.#neck.position.y + across * sin + along * cos];
      }));
    }
    if (this.#ball) rings.push(BALL_RING.map(([x, y]): Point => [this.#ballAt.x + x, this.#ballAt.y + y]));
    return rings;
  }

  /** Draws the body in this pose, cuts it out and puts the head where the neck now is. */
  show(pose: Rig): void {
    if (this.#gone) return;
    const rig = this.facing ? (this.#faced = faced(pose, this.facing, this.#faced)) : pose;
    const picture = this.#figure.print(rig);
    this.#shown = rig;
    this.#picture = picture;
    if (this.#body) this.#body.recut(picture.shape, { height: picture.height, origin: picture.origin });
    else {
      this.#body = this.stage.paper.piece({ shape: picture.shape, height: picture.height, origin: picture.origin, flex: 5, dots: TUNING.bodyDots, print: { ...this.#print, flats: picture.flats, plate: picture.ink } });
      this.card.add(this.#body.object);
    }
    this.#hold(rig, picture.ball === true);
    this.#follow(rig, picture);
  }

  /** The photo can come later than the body, so the head is put on whenever it is there. */
  wear(head: Head): void {
    if (this.#gone || this.#headIs === head) return;
    /* The same scissor cut, only the photo was missing. */
    if (this.#head && this.#headIs?.shape === head.shape) { this.#head.print({ photo: head.photo, ink: head.ink }); this.#headIs = head; return; }
    this.#head?.dispose();
    this.#headIs = head;
    const height = head.height * TUNING.headSize;
    this.#head = this.stage.paper.piece({ shape: head.shape, height, origin: head.pin, thickness: 0.03, dots: TUNING.faceDots, print: { ...this.#print, photo: head.photo, ink: head.ink, ...(head.mask ? { flats: head.mask, plate: head.mask } : {}) } });
    this.#neck.add(this.#head.object);
    this.#turnHead();
  }

  print(next: Partial<Print>): void {
    Object.assign(this.#print, next);
    this.#body?.print(next);
    this.#head?.print(next);
    this.#printBall();
  }

  /** Black paper cut along the lines of this very drawing, lying on the card and ready to be ripped off. Hold the pose until it is open. */
  wrap(manner: TearOptions["manner"], seed: number): Tear | null {
    const [picture, chest] = [this.#picture, this.#shown?.at.chest];
    if (!picture || !chest) return null;
    const { shape, height, width, origin, ink } = picture;
    const parts: TearPart[] = [{ shape, height, origin, mask: ink }];
    const head = this.#headIs;
    if (head) {
      const { position, rotation } = this.#neck;
      const tall = head.height * TUNING.headSize;
      parts.push({ shape: head.shape, height: tall, origin: head.pin, mask: head.mask ?? head.photo, at: [position.x, position.y], turn: rotation.z, depth: position.z + Math.sin(TUNING.headOut) * tall * 0.8 });
    }
    if (this.#ball) parts.push({ ...BALL_CUT, mask: ballsOf(this.stage).picture, at: [this.#ballAt.x, this.#ballAt.y], depth: this.#ballAt.z });
    /* A blow lands on the chest. By hand it is pulled up from the shoes, so the face comes last. */
    const from: Point = manner === "hit" ? [origin[0] + (chest[0] + 0.04) / width, origin[1] - (chest[1] - 0.05) / height] : [0.5, 1];
    const tear = this.stage.paper.tear({ shape, height, parts, from, manner, seed });
    this.card.add(tear.object);
    return tear;
  }

  /** The ball has left their hands for good. Whoever takes it here has to give it back to the bag. */
  release(): Piece | null { const ball = this.#ball; this.#ball = null; return ball; }

  /** Curls the whole cut-out, as a slap or a gust does. The head stays flat, faces are never bent out of shape. */
  bend(across: number, along: number, twist = 0): void {
    this.#curl.across = across;
    this.#curl.along = along;
    this.#body?.bend(across, along, twist);
    this.#seat();
  }

  /** A knock that the head answers a moment later than the body. */
  jolt(roll: number, nod: number): void { this.#roll.kick(roll); this.#nod.kick(nod); }
  /** Curls the card and lets it spring back. */
  spring(power: number): void { this.#spring.kick(power); }
  /** Everything that swings stops where it belongs. */
  calm(): void { this.#roll.still(); this.#nod.still(); this.#spring.still(); this.#glance = 0; this.bend(0, 0); }
  /** Look to one side, -1 left to 1 right. */
  glance(side: number): void { this.#glance = side; }

  /** Once for every held pose. Returns true while something still swings. */
  step(seconds: number): boolean {
    if (this.#gone) return false;
    this.#roll.step(seconds, this.#glance * 0.07);
    this.#nod.step(seconds);
    this.#spring.step(seconds);
    this.bend(this.#spring.at, 0);
    return !(this.#roll.resting && this.#nod.resting && this.#spring.resting);
  }

  dispose(): void {
    if (this.#gone) return;
    this.#gone = true;
    this.#body?.dispose();
    this.#head?.dispose();
    if (this.#ball) ballsOf(this.stage).give(this.#ball);
    this.#ball = null;
    this.#figure.dispose();
    this.object.removeFromParent();
  }

  /** The ball is a cut-out of its own, unless it was printed together with the fingers around it. In one hand it lies behind the fingers, in two hands in front of the shirt unless they reach away from us. */
  #hold({ ball, at }: Rig, printed: boolean): void {
    if (!ball || printed) { if (this.#ball) ballsOf(this.stage).give(this.#ball); this.#ball = null; return; }
    if (!this.#ball) { this.#ball = ballsOf(this.stage).take(); this.card.add(this.#ball.object); this.#printBall(); }
    const wrist = ball.held === "L" ? at.wristL : at.wristR;
    /* Pulled down through the ring by both hands, it is on the far side of the face. */
    const behind = ball.held === "both" ? ball.at[2] < -0.1 : ball.held !== null && Math.hypot(ball.at[0], ball.at[1] - at.hips[1]) > 0.42 && ball.at[2] < wrist[2] + 0.16;
    /* Once it is thrown it flies where the rim and the net really are. */
    Object.assign(this.#ballAt, { x: ball.at[0], y: ball.at[1], z: ball.held === null ? ball.at[2] : behind ? -0.055 : 0.075 });
    this.#ball.object.rotation.z = spinOf(ball.turn);
  }
  #printBall(): void { const { blackout = 0, loud = 0, lift = 0 } = this.#print; this.#ball?.print({ blackout, loud, lift }); }

  #follow(rig: Rig, picture: FigurePicture): void {
    const { neck } = picture.anchors;
    turned.fromArray(rig.turn.head as unknown as number[]);
    up.set(0, 1, 0).applyQuaternion(turned);
    ahead.set(0, 0, 1).applyQuaternion(turned);
    this.#pose.roll = Math.atan2(up.x, Math.max(up.y, 0.2));
    this.#pose.nod = Math.asin(Math.min(Math.max(up.z, -1), 1));
    this.#pose.yaw = Math.atan2(ahead.x, Math.max(ahead.z, 0.2));
    /* The end of the throat in the photo goes to where the neck grows out of the shoulders. */
    const [side, tall] = [Math.sin(neck.angle), Math.cos(neck.angle)];
    this.#throat.x = rig.at.neck[0] + side * TUNING.throat;
    this.#throat.y = rig.at.neck[1] + tall * TUNING.throat;
    this.#throat.turn = neck.angle;
    Object.assign(this.#curl, { width: picture.width, height: picture.height, originX: picture.origin[0] });
    this.#seat();
  }

  /** Puts the pin on the card, also where the card is curled. */
  #seat(): void {
    curled(this.#curl, this.#throat.x, this.#throat.y, this.#place);
    this.#neck.position.set(this.#place.x, this.#place.y, this.#place.z);
    this.#turnHead();
    if (!this.#ball) return;
    curled(this.#curl, this.#ballAt.x, this.#ballAt.y, this.#place);
    this.#ball.object.position.set(this.#place.x, this.#place.y, this.#place.z + this.#ballAt.z);
  }

  #turnHead(): void {
    const tilt = this.#headIs?.tilt ?? 0;
    const yaw = this.#pose.yaw * 0.45 + this.#glance * 0.3;
    /* A head that looks aside would cut into the card with one cheek, so it comes forward by as much. */
    this.#neck.position.z = this.#place.z + Math.abs(Math.sin(yaw)) * TUNING.cheek;
    /* The throat goes through the card like a paper doll's, so the head has to lean out of it: then no edge and no shadow shows where they meet. It never swings back into the card, or the shoulders would hide the chin. */
    const out = Math.max(TUNING.headOut + this.#pose.nod * 0.2 + this.#nod.at, TUNING.headLeast);
    this.#neck.rotation.set(this.#place.lean + out, yaw, tilt - this.#pose.roll + this.#roll.at, "ZYX");
  }
}
