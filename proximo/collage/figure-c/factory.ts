import type { AnchorName, Bones, CreateFigureFactory, Figure, FigurePicture, Look, Paint, Point, Rig, Vec3 } from "../contract";
import { HEAD_RISE } from "../moves/bones";
import type { WebGLRenderTarget } from "three";
import { PATTERNS } from "./cloth/tailor";
import { traceBody } from "./cut/outline";
import { Scissors } from "./cut/scissors";
import { plateTarget, Press } from "./press/press";
import { poseBody, type Posed } from "./solid/body";
import { reach, size, sub } from "./solid/vector";

/** Width and height of the plates in pixels. */
const PIXELS = { hero: 1280, court: 640, small: 288 } as const;

/** Players made of bones, muscle, cloth and ink. See README.md. */
export const createFigureFactory: CreateFigureFactory = ({ renderer }) => {
  const press = new Press(renderer);
  const scissors = new Scissors();
  const open = new Set<Figure>();

  const figure = (look: Look, bones: Bones, paint: Paint, detail: keyof typeof PIXELS = "court"): Figure => {
    let target: WebGLRenderTarget | null = plateTarget(PIXELS[detail], PIXELS[detail]);
    const cut = PATTERNS[look.cut];
    const border = 0.031 * (bones.body + bones.head * HEAD_RISE);
    const print = (rig: Rig): FigurePicture => {
      target ??= plateTarget(PIXELS[detail], PIXELS[detail]);
      const body = poseBody(rig);
      scissors.clear();
      traceBody(scissors, body, cut, 0.3);
      const out = scissors.cut(border, border * 0.2);
      press.print(rig, look, paint, target, out);
      const at = (place: Vec3): Point => [(place[0] - out.left) / out.width, 1 - (place[1] - out.bottom) / out.height];
      return {
        shape: out.shape, width: out.width, height: out.height, origin: at([0, 0, 0]),
        flats: target.textures[0] as FigurePicture["flats"], ink: target.textures[1] as FigurePicture["ink"], anchors: anchorsOf(body, at, out.height),
      };
    };
    const made: Figure = { look, bones, print, dispose: () => { target?.dispose(); target = null; open.delete(made); } };
    open.add(made);
    return made;
  };
  return {
    ready: Promise.resolve(),
    figure,
    restore: () => undefined,
    dispose: () => { for (const made of [...open]) made.dispose(); press.dispose(); },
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
