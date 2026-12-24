import type { Matrix4, Vector3, Vector4, WebGLRenderTarget } from "three";
import type { AnchorName, Bones, Figure, FigurePicture, Look, Paint, Point, Rig } from "../contract";
import { Skeleton } from "./body/skeleton";
import { CLOTH_UNIT, Skin } from "./body/skin";
import { Scissors } from "./cut/scissors";
import { LENS, lensX, lensY, Sticks } from "./cut/shadow";
import { HeldBall, inHand, type Balls } from "./ball/ball";
import { hang, hem, jerseyFlesh, shortsFlesh, waistband } from "./dress/cloth";
import { Folds } from "./dress/folds";
import { Hoops } from "./dress/hoops";
import { letterColour, LetterBox } from "./dress/letters";
import { outfitOf, wornBy, type Outfit, type Worn } from "./dress/outfit";
import { Feet } from "./feet/feet";
import { cloth, lightOf, PAPER, rgb } from "./print/colour";
import type { Printer } from "./print/printer";

export type Detail = "hero" | "court" | "small";
/** Width and height of the finished picture in pixels, and how much finer the plates are. */
export type Size = readonly [number, number, number];
/** Cream border in metres. About three percent of a typical figure. */
export const BORDER = 0.05;
const LINE = 0.0125;

/** Everything a figure needs while it is being printed. Shared by all figures, because only one is on the bench at a time. */
export class Bench {
  readonly skeleton = new Skeleton();
  readonly skin = new Skin();
  readonly hoops = new Hoops();
  readonly folds = new Folds();
  readonly sticks = new Sticks();
  readonly scissors = new Scissors();
  readonly hems = [hem(), hem()] as const;
  readonly bounds = new Float64Array(4);
  readonly letters = new LetterBox();
  readonly feet: Feet;
  readonly ball: HeldBall;
  constructor(printer: Printer) { this.feet = new Feet(printer); this.ball = new HeldBall(printer); }
  dispose(): void { this.letters.dispose(); this.feet.dispose(); this.ball.dispose(); }
}

export function hashOf(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

export class PrintedFigure implements Figure {
  readonly target: WebGLRenderTarget;
  private readonly over: number;
  private readonly outfit: Outfit;
  private readonly worn: Worn;
  private readonly salt: number;
  private last: Rig | null = null;

  constructor(private readonly printer: Printer, private readonly bench: Bench, readonly look: Look, readonly bones: Bones, private readonly paint: Paint, size: Size, private readonly balls: Balls = "all", private readonly gone: (figure: PrintedFigure) => void = () => undefined) {
    this.target = printer.paper(size[0], size[1]);
    this.over = size[2];
    this.outfit = outfitOf(look);
    this.worn = wornBy(look);
    this.salt = hashOf(look.id) % 9973;
  }

  /** Repeatable chance, the same for this player every time. */
  private readonly seed = (index: number): number => { const x = Math.sin((this.salt + 1) * 12.9898 + index * 78.233) * 43758.5453; return x - Math.floor(x); };

  /** Prints the last pose once more, after the graphics card forgot it. */
  again(): void { if (this.last) this.print(this.last); }

  print(rig: Rig): FigurePicture {
    this.last = rig;
    const { bench, printer, outfit } = this;
    const { skeleton, skin, hoops, folds, sticks, hems } = bench;
    const { flesh, rings, plan } = printer;
    skeleton.pose(rig);
    flesh.begin();
    skin.flesh(flesh, skeleton, rig);
    hang(hems[0], skeleton, skeleton.left, rig, outfit);
    hang(hems[1], skeleton, skeleton.right, rig, outfit);
    const shorts = shortsFlesh(flesh, skeleton, rig, hems, outfit);
    const jersey = jerseyFlesh(flesh, skeleton, rig, outfit);
    skin.rings(rings, plan, skeleton, rig, outfit, this.worn);
    hoops.jersey(rings, plan, skeleton, rig, outfit, jersey, skin);
    hoops.shorts(rings, plan, skeleton, rig, outfit, shorts, hems, skin);
    folds.pose(skeleton, rig, outfit, this.seed);
    flesh.upload(); rings.upload();
    bench.feet.wear(outfit.shoe, skeleton, rig, this.paint);
    const ball = inHand(rig, this.balls);
    bench.ball.hold(ball);

    sticks.pose(skeleton, rig, hems, skin.hands, outfit, { tall: 0.12, wide: 0.148 }, ball);
    if (ball && this.balls === "behind") sticks.cover(ball);
    const box = bench.bounds;
    sticks.bounds(box);
    const margin = BORDER * 1.35;
    let left = (box[0] as number) - margin; let bottom = (box[1] as number) - margin;
    let width = (box[2] as number) + margin - left; let height = (box[3] as number) + margin - bottom;
    const aspect = this.target.width / this.target.height;
    if (width / height < aspect) { const more = height * aspect - width; left -= more / 2; width += more; } else { const more = width / aspect - height; bottom -= more / 2; height += more; }

    this.dress(rig, left, bottom, width, height);
    const spot = (x: number, y: number, z: number): Point => [(lensX(x, z) - left) / width, 1 - (lensY(y, z) - bottom) / height];
    const anchors = this.anchors(rig, spot, height);
    const neck = anchors.neck.at;
    const tilt = anchors.neck.angle; const tall = rig.bones.head;
    const middle = tall * 0.5;
    const head = [neck[0] * width + Math.sin(tilt) * middle, (1 - neck[1]) * height + Math.cos(tilt) * middle, tall * 0.36, tall * 0.5] as const;
    printer.print(this.target, this.over, width, height, head, this.seed(5));
    const shape = bench.scissors.cut(sticks, left, bottom, width, height, BORDER, this.seed);
    return { shape, width, height, origin: spot(0, 0, 0), flats: this.target.textures[0] as FigurePicture["flats"], ink: this.target.textures[1] as FigurePicture["ink"], anchors };
  }

  private dress(rig: Rig, left: number, bottom: number, width: number, height: number): void {
    const { bench, printer, outfit, paint } = this; const { uniforms } = printer; const { skeleton } = bench; const { chest, build } = skeleton; const u = build.muscle; const { bones } = rig;
    const four = (name: string, a: number, b: number, c: number, d: number): void => { (uniforms[name]?.value as Vector4).set(a, b, c, d); };
    four("uFrame", left, bottom, 1 / width, 1 / height);
    const lens = uniforms.uLens?.value as Vector4; lens.x = LENS.near; lens.y = LENS.eye; lens.z = LENS.tilt;
    rgb(paint.skin ?? PAPER, uniforms.uSkin?.value as Vector3); cloth(paint.jersey, uniforms.uJersey?.value as Vector3); cloth(paint.trim, uniforms.uTrim?.value as Vector3);
    rgb(paint.piping, uniforms.uPiping?.value as Vector3); rgb(PAPER, uniforms.uSock?.value as Vector3);
    const wear = outfit.jersey; const scale = u / CLOTH_UNIT;
    four("uNeck", wear.neckWide * scale, wear.neckDeep * scale, 0.045 * scale, wear.vee);
    const rest = 0.8 * bones.chest;
    const straps = uniforms.uStrap?.value as Vector4[];
    [skeleton.left, skeleton.right].forEach((limb, at) => {
      const at3 = limb.shoulder.at;
      const jx = Math.abs(chest.local(0, at3[0] as number, at3[1] as number, at3[2] as number)); const jy = chest.local(1, at3[0] as number, at3[1] as number, at3[2] as number);
      const edge = wear.neckWide * scale + (jx - wear.neckWide * scale) * wear.strap * 0.74;
      (straps[at] as Vector4).set(edge, jy + 0.01, rest - wear.armDeep * scale + 0.35 * (jy - rest), 0);
    });
    const a = chest.axes; const o = chest.at;
    const row = (i: number): number => -((a[i] as number) * (o[0] as number) + (a[i + 1] as number) * (o[1] as number) + (a[i + 2] as number) * (o[2] as number));
    (uniforms.uChest?.value as Matrix4).set(a[0] as number, a[1] as number, a[2] as number, row(0), a[3] as number, a[4] as number, a[5] as number, row(3), a[6] as number, a[7] as number, a[8] as number, row(6), 0, 0, 0, 1);
    four("uChestSize", bones.chest, 0.13 * scale, 0.06 * bones.chest, scale);
    letterColour(paint, uniforms.uJersey?.value as Vector3, uniforms.uLetter?.value as Vector4);
    four("uTrims", wear.trim * scale, outfit.shorts.band * scale, outfit.shorts.stripe * scale, bench.hoops.band);
    four("uLegs", bench.hoops.legs[0] as number, bench.hoops.legs[1] as number, outfit.shorts.vent * bones.thigh, outfit.shorts.belt ? 1 : 0);
    const h = skeleton.hips; const belt = waistband(rig);
    four("uBelt", h.axes[3] as number, h.axes[4] as number, h.axes[5] as number, (h.axes[3] as number) * h.point(0, 0, belt, 0) + (h.axes[4] as number) * h.point(1, 0, belt, 0) + (h.axes[5] as number) * h.point(2, 0, belt, 0));
    /* The letters slide a little towards the reader when the chest is turned, so the last one can still be read. */
    const aside = Math.atan2(a[2] as number, a[8] as number);
    four("uSockRib", outfit.socks.stripes, outfit.socks.slouch, this.worn.shirt ? 1 : 0, Math.max(-0.24, Math.min(0.24, aside * 0.42)));
    this.gear();
    if (uniforms.uFolds) uniforms.uFolds.value = [bench.folds.jerseyEnd, bench.folds.count];
    if (uniforms.uFold) uniforms.uFold.value = bench.folds.data;
    if (uniforms.uLine) uniforms.uLine.value = LINE;
    if (uniforms.uDroop) uniforms.uDroop.value = wear.blouse * scale * 0.55;
    (uniforms.uWave?.value as Vector3).set(this.seed(11) * 6.28, this.seed(12) * 6.28, this.seed(13) * 6.28);
    if (uniforms.uLettered) uniforms.uLettered.value = paint.code ? 1 : 0;
    if (paint.code && uniforms.uLetters) uniforms.uLetters.value = bench.letters.take(paint.code);
  }

  private gear(): void {
    const { worn, paint } = this; const { uniforms } = this.printer;
    (uniforms.uGear?.value as Vector4).set(worn.bands ? 1 : 0, worn.sleeve, worn.pads ? 1 : 0, worn.tights ? 1 : 0);
    const dark = lightOf(paint.jersey) < 0.25 ? paint.jersey : lightOf(paint.trim) < 0.45 ? paint.trim : PAPER;
    cloth(dark, uniforms.uSleeve?.value as Vector3);
    cloth(lightOf(paint.jersey) > 0.8 ? paint.trim : PAPER, uniforms.uBand?.value as Vector3);
  }

  private anchors(rig: Rig, spot: (x: number, y: number, z: number) => Point, height: number): FigurePicture["anchors"] {
    const { skeleton } = this.bench; const { chest, neck, head, build, left, right } = skeleton; const { bones } = rig;
    const at = (frame: typeof chest, x: number, y: number, z: number): Point => spot(frame.point(0, x, y, z), frame.point(1, x, y, z), frame.point(2, x, y, z));
    const angle = (frame: typeof chest, sign: number): number => Math.atan2((frame.axes[3] as number) * sign, (frame.axes[4] as number) * sign);
    const make = (point: Point, turn: number, size: number): FigurePicture["anchors"][AnchorName] => ({ at: point, angle: turn, size: size / height });
    const share = 0.62;
    return {
      neck: make([0, 1].map((i) => (at(neck, 0, 0, 0)[i] as number) * (1 - share) + (at(head, 0, 0, 0)[i] as number) * share) as unknown as Point, angle(head, 1), 0.112 * build.muscle),
      chest: make(at(chest, 0, 0.4 * bones.chest, 0.1 * build.muscle), angle(chest, 1), bones.shoulders * 0.8),
      handL: make(at(left.wrist, 0, -0.5 * bones.hand, 0), angle(left.wrist, -1), bones.hand), handR: make(at(right.wrist, 0, -0.5 * bones.hand, 0), angle(right.wrist, -1), bones.hand),
      footL: make(at(left.toe, 0, 0, 0), angle(left.ankle, 1), bones.foot), footR: make(at(right.toe, 0, 0, 0), angle(right.ankle, 1), bones.foot),
    };
  }

  dispose(): void { this.target.dispose(); this.gone(this); }
}
