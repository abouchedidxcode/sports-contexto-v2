import type { AnchorName, Bones, CreateFigureFactory, Figure, FigurePicture, Look, Paint, Point, Quality, Rig, Vec3 } from "../contract";
import { createMoves } from "../moves";
import { HEAD_RISE } from "../moves/bones";
import type { WebGLRenderTarget } from "three";
import { PATTERNS } from "./cloth/tailor";
import { layOn } from "./cloth/touch";
import { traceBody } from "./cut/outline";
import { Scissors } from "./cut/scissors";
import { plates, type PlateSize } from "./press/copy";
import { Press, type Grain } from "./press/press";
import { poseBody, type Posed } from "./solid/body";
import { reach, size, sub } from "./solid/vector";

type Detail = "hero" | "court" | "small";
interface Plan extends PlateSize { readonly grain: Grain }
/** Pixels of the plates and how finely the body is laid out. Taller than wide, like most poses. */
const PLANS: Record<Quality, Record<Detail, Plan>> = {
  high: { hero: { width: 1088, height: 1600, grain: "fine" }, court: { width: 576, height: 832, grain: "middle" }, small: { width: 256, height: 384, grain: "coarse" } },
  mid: { hero: { width: 960, height: 1408, grain: "fine" }, court: { width: 512, height: 736, grain: "middle" }, small: { width: 256, height: 384, grain: "coarse" } },
  low: { hero: { width: 736, height: 1088, grain: "middle" }, court: { width: 416, height: 608, grain: "coarse" }, small: { width: 224, height: 320, grain: "coarse" } },
};

/** Players made of bones, muscle, cloth and ink. See README.md. */
export const createFigureFactory: CreateFigureFactory = ({ renderer, quality }) => {
  const press = new Press(renderer);
  const scissors = new Scissors();
  const plan = PLANS[quality];
  /** Everybody who is drawn at the moment, and how to draw them once more. */
  const open = new Map<Figure, { detail: Detail; again: () => void }>();

  const figure = (look: Look, bones: Bones, paint: Paint, detail: Detail = "court"): Figure => {
    const size = plan[detail];
    let target: WebGLRenderTarget | null = null;
    let last: Rig | null = null;
    const cut = PATTERNS[look.cut];
    const border = 0.031 * (bones.body + bones.head * HEAD_RISE);
    const print = (rig: Rig): FigurePicture => {
      target ??= plates(size);
      last = rig;
      const body = layOn(poseBody(rig), rig, cut);
      scissors.clear();
      traceBody(scissors, body, cut, 0.3);
      const out = scissors.cut(border, border * 0.2);
      press.print(rig, body, look, paint, target, out, size.grain);
      const at = (place: Vec3): Point => [(place[0] - out.left) / out.width, 1 - (place[1] - out.bottom) / out.height];
      return {
        shape: out.shape, width: out.width, height: out.height, origin: at([0, 0, 0]),
        flats: target.textures[0] as FigurePicture["flats"], ink: target.textures[1] as FigurePicture["ink"], anchors: anchorsOf(body, at, out.height), ball: body.ball !== null,
      };
    };
    const made: Figure = {
      look, bones, print,
      dispose: () => {
        target?.dispose();
        target = null;
        last = null;
        open.delete(made);
        /* The large sheet is only for the reveal and the finale. */
        if (detail === "hero" && ![...open.values()].some((other) => other.detail === "hero")) press.copier.drop(size);
      },
    };
    open.set(made, { detail, again: () => { if (last) print(last); } });
    return made;
  };
  /** Shaders are translated in the background, then one small print nobody sees makes the card build everything it needs, so that no later print stutters. */
  const warm = async (): Promise<void> => {
    await press.warm().catch(() => undefined);
    const { stranger, move } = createMoves();
    const nobody = figure({ id: "", height: 200, weight: 100, source: "typical", hand: "R", cut: "loose", style: "slasher", gear: [] }, stranger, { skin: null, jersey: "#808080", trim: "#404040", piping: "#ffffff", code: null }, "small");
    nobody.print(move("stand").pose(0, stranger));
    nobody.dispose();
  };
  return {
    ready: warm(),
    figure,
    /* three.js sends meshes, textures and sheets again by itself. Only what was printed on them has to be printed once more. */
    restore: () => { for (const { again } of open.values()) again(); },
    dispose: () => { for (const made of [...open.keys()]) made.dispose(); press.dispose(); },
  };
};

function anchorsOf(body: Posed, at: (place: Vec3) => Point, height: number): FigurePicture["anchors"] {
  const { trunk, girth, bones, hands, legs } = body;
  const lean = (up: Vec3): number => Math.atan2(up[0], up[1]);
  const anchor = (place: Vec3, angle: number, long: number): FigurePicture["anchors"][AnchorName] => ({ at: at(place), angle, size: long / height });
  const [handL, handR] = hands;
  const [legL, legR] = legs;
  const palm = (index: 0 | 1): Vec3 => { const hand = index === 0 ? handL : handR; return reach(hand.frame.at, hand.ahead, hand.long * 0.5); };
  const toe = (leg: Posed["legs"][number]): Vec3 => reach(leg.foot.at, leg.foot.z, bones.foot * 0.3);
  return {
    neck: anchor(trunk.head.at, lean(trunk.head.y), girth.neck * 2), chest: anchor(trunk.chest.at, lean(trunk.chest.y), size(sub(body.arms[0].upper.at, body.arms[1].upper.at))),
    handL: anchor(palm(0), lean(handL.frame.y), handL.long), handR: anchor(palm(1), lean(handR.frame.y), handR.long),
    footL: anchor(toe(legL), lean(legL.foot.y), bones.foot), footR: anchor(toe(legR), lean(legR.foot.y), bones.foot),
  };
}
