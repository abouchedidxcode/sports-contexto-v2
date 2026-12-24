import { Group, Mesh, Vector2 } from "three";
import { COVER_PALETTE, type AnswerView, type Palette, type Shot, type StageClock, type StageContext, type StageFrame } from "../../contract";
import { freeHeight, freeWidth } from "../../engine/framing";
import { Leaf } from "../book/leaf";
import { CORNER_LEAN } from "../book/poses";
import { DESK_Y } from "../desk/desk";
import { FREE_Z, PAGE_LENGTH, SPINE_Z } from "../layout";
import { penInk } from "../pen/ink";
import { Pen } from "../pen/pen";
import { dice } from "../print/dice";
import { createPlate } from "../print/plate";
import type { Shade } from "../print/shade";
import { drawArt } from "./art";
import { drawChain } from "./chain";
import { createLid, LID_FIRST } from "./lid";
import { planCover, unitsFor, type CoverPlan } from "./places";

/** The front of the magazine: a page of its own that lifts off the first spread. */
export interface Cover {
  readonly root: Group;
  readonly page: Leaf;
  readonly plan: CoverPlan;
  /** Angle of the loose corner at this distance from the binding, as it lies there. */
  corner(distance: number): number;
  dress(chain: readonly AnswerView[]): void;
  /** Colours of the spread behind it, for the inside. */
  announce(palette: Palette): void;
  /** Lies on the desk, one corner a little loose, moving with the air. */
  rest(clock: StageClock): void;
  /** `open` 0 to 1: how far it has left the desk. */
  lift(open: number): void;
  /** Nobody sees it any more. */
  put(): void;
  shot(): Shot;
  update(clock: StageClock): void;
  restore(): void;
  dispose(): void;
}

const PITCH = 80;
/** The closed flaps of the first spread lie between the cover and the desk. */
export const PILE = 0.22;
const CORNER = { length: 4.4, angle: 0.62 } as const;

/** Drawn again only when the free part of the window has really changed. */
const planKey = ({ half, floor, ball, links }: CoverPlan): string => [half, floor, ball.y, ball.radius, links.length, links[0]?.size ?? 0].map((value) => value.toFixed(1)).join(" ");

/** The other pages under the cover, never quite straight. */
function drawBlock(pen: Pen, half: number): void {
  const roll = dice(9);
  for (let i = 5; i >= 0; i--) {
    const [x, y, turn] = [0.03 + i * 0.05 + roll() * 0.04, 0.03 + i * 0.045 + roll() * 0.04, (roll() - 0.5) * 0.008];
    pen.lift = DESK_Y + 0.3 - i * 0.045;
    pen.within(x, y, turn, 1, () => pen.fill([[-half, SPINE_Z], [half, SPINE_Z], [half, FREE_Z], [-half, FREE_Z]], { ink: i % 3 === 1 ? "#cfc3a6" : i % 3 === 2 ? "#a99c80" : "#e9dcc0" }));
  }
}

export function createCover(stage: StageContext, shade: Shade): Cover {
  const root = new Group();
  root.name = "cover";
  root.visible = false;
  const page = new Leaf();
  const [press, loose, pile] = [penInk(shade, { flat: true }), penInk(shade, { near: [LID_FIRST + 0.12, 4] }), penInk(shade)];
  for (const ink of [press, loose, pile]) ink.stock(COVER_PALETTE);
  /* What is glued on top may hang over the edge, so it does not fold with the flaps. */
  loose.follow({ uniforms: { ...page.uniforms, uGates: { value: new Vector2() } } });
  pile.follow(new Leaf());
  const plate = createPlate(stage);
  const lid = createLid(shade);
  const sheet = (ink: typeof loose, name: string, order: number): Mesh => {
    const mesh = new Mesh(undefined, ink.material);
    mesh.frustumCulled = false;
    mesh.name = name;
    mesh.renderOrder = order;
    root.add(mesh);
    return mesh;
  };
  const block = sheet(pile, "pages under the cover", 0);
  lid.mesh.renderOrder = 1;
  root.add(lid.mesh);
  const chainMesh = sheet(loose, "the seven", 2);
  let plan = planCover(stage.rig.frame);
  let shown: readonly AnswerView[] = [];
  let drawn = "";
  let air = 1;

  const draw = (): void => {
    const { frame } = stage.rig;
    const key = planKey(plan);
    plate.print(`${key} ${frame.width} ${frame.height}`, { left: -plan.half, right: plan.half, top: SPINE_Z, bottom: FREE_Z }, (stage.renderer.getPixelRatio() * 1.12) / unitsFor(frame, plan.half), press, () => { const pen = new Pen(); pen.bends = false; drawArt(pen, plan); return pen; });
    lid.show(plate);
    const now = `${key} ${shown.map(({ id, how }) => `${id}${how}`).join()}`;
    if (now === drawn) return;
    drawn = now;
    const [pen, under] = [new Pen(), new Pen()];
    drawChain(pen, plan, shown);
    drawBlock(under, plan.half);
    chainMesh.geometry.dispose();
    block.geometry.dispose();
    chainMesh.geometry = pen.finish();
    block.geometry = under.finish();
  };

  const corner = (distance: number): number => {
    const tip = plan.half * Math.sin(CORNER_LEAN) + PAGE_LENGTH * Math.cos(CORNER_LEAN);
    const share = Math.min(1, Math.max(0, (distance - tip + CORNER.length) / CORNER.length));
    return CORNER.angle * air * share * share * (3 - 2 * share);
  };

  return {
    root, page, corner,
    get plan() { return plan; },
    dress(chain) { shown = chain; plan = planCover(stage.rig.frame); draw(); },
    announce: (palette) => lid.dress(palette),
    rest(clock) {
      const now = stage.calm ? 0 : clock.now;
      air = 0.72 + 0.5 * (0.5 + 0.5 * Math.sin(now * 0.9) * Math.sin(now * 0.37 + 1));
      page.lean = CORNER_LEAN;
      page.lift = PILE;
      page.gates.set(-Math.PI, -Math.PI);
      page.middle = plan.half;
      page.shape(corner);
      lid.pose(page, plan.half);
      block.visible = true;
      loose.air.y = 1;
    },
    lift(open) {
      page.middle = plan.half;
      lid.pose(page, plan.half);
      block.visible = open < 0.35;
      loose.air.y = Math.max(0.15, 1 - open * 2.4);
    },
    put() { root.visible = false; plate.release(); },
    shot() {
      const frame: StageFrame = stage.rig.frame;
      const units = unitsFor(frame, plan.half);
      const middle = frame.top + freeHeight(frame) / 2 - frame.height / 2;
      return { target: [0, 0, (FREE_Z + SPINE_Z) / 2 + (middle * units) / Math.sin((PITCH * Math.PI) / 180)], width: units * freeWidth(frame), height: units * freeHeight(frame), pitch: PITCH, yaw: 0, lens: 24 };
    },
    update(clock) {
      loose.air.x = stage.calm ? 0 : clock.step;
      loose.air.z = stage.calm ? 0 : 1;
      if (!root.visible) return;
      const next = planCover(stage.rig.frame);
      if (planKey(next) !== planKey(plan)) { plan = next; draw(); }
    },
    restore: () => plate.restore(),
    dispose() {
      chainMesh.geometry.dispose();
      block.geometry.dispose();
      for (const ink of [press, loose, pile]) ink.dispose();
      lid.dispose();
      plate.release();
      root.removeFromParent();
    },
  };
}
