import { Group, Mesh, Vector2, type BufferGeometry } from "three";
import { RIM_HEIGHT } from "../contract/court";
import type { StageClock, StageContext } from "../contract/engine";
import type { Palette } from "../contract/palettes";
import type { Piece } from "../contract/paper";
import type { CreateHoop, Hoop } from "../contract/parts";
import type { Point } from "../draw";
import { boardFor, drawPlate, PLATE } from "./drawing/board";
import { burst } from "./drawing/rays";
import { box } from "./drawing/shapes";
import { standFor } from "./drawing/stand";
import { CARD, hung, LAYER, NET_ORDER, RIM, sightFor } from "./measures";
import { modelFor } from "./models";
import { netMaterial } from "./net/material";
import { Strands } from "./net/strands";
import { NetSwing, type Bend } from "./net/swing";
import { pressMaterial } from "./press/material";
import { createPlates, type Field } from "./press/plates";
import { cuttingOf, inset, printedSheet, type PrintedArea } from "./press/sheet";
import { lively, settle, swing, swingOf } from "./springs";

/** Where every part is drawn on the sheet. */
const FIELD = {
  board: { x: 0, y: 0, width: 1096, height: 768, left: -1.44, top: 4.4, scale: 380 },
  tower: { x: 1100, y: 0, width: 184, height: 600, left: -0.36, top: 2.9, scale: 250 },
  base: { x: 1100, y: 604, width: 304, height: 164, left: -0.66, top: 0.76, scale: 230 },
  plate: { x: 1288, y: 0, width: 116, height: 132, left: -0.19, top: 3.06, scale: 300 },
  first: { x: 1288, y: 140, width: 56, height: 56, left: 0, top: 1, scale: 56 },
  second: { x: 1348, y: 140, width: 56, height: 56, left: 0, top: 1, scale: 56 },
} satisfies Record<string, Field>;
/** A flat colour for anything of any size: every point of it looks at the middle of a swatch. */
const flat = (field: Field): Field => ({ ...field, x: field.x + field.width / 2, y: field.y + field.height / 2, scale: 0 });
/** The board turns around its lower edge, where the arm of the stand holds it. */
const BOARD_FOOT = 2.6;
const PHYSICS = 1 / 120;
/** How far the ring bends down and the board leans forward when somebody hangs on it, in radians. */
const DIP = 0.34;
const LEAN = 0.17;

export const createHoop: CreateHoop = (stage: StageContext): Hoop => {
  const { paper } = stage;
  const root = new Group();
  root.name = "paper-hoop";
  /* The fold runs along the foot of the stand. Everything is a layer in front of it and closes with the page. */
  const fold = new Group();
  const board = new Group();
  const stand = new Group();
  fold.position.z = LAYER.tower;
  board.position.set(0, BOARD_FOOT, LAYER.board - LAYER.tower);
  root.add(fold);
  fold.add(stand, board);

  const plates = createPlates();
  const boardPress = pressMaterial(paper.shade, plates, { place: [3.1, 7.7], shaded: true, least: 0 });
  const standPress = pressMaterial(paper.shade, plates, { place: [11.3, 2.9], shaded: false, least: 0.041 });
  const netPress = netMaterial(paper.shade);
  const presses = [boardPress, standPress, netPress];
  const swinging = new NetSwing();
  const strands = new Strands();

  const card = (into: Group, z: number, thickness: number, stock: "cream" | "black" = "cream", crease = 0.35): Piece => {
    const piece = paper.piece({ height: 1, width: 1, thickness, crease, back: "kraft", print: { stock } });
    piece.object.position.z = z;
    into.add(piece.object);
    return piece;
  };
  const towerCard = card(stand, 0, CARD.stand, "black");
  const baseCard = card(stand, LAYER.base - LAYER.tower, CARD.stand, "black");
  const raysCard = card(board, LAYER.rays - LAYER.board, CARD.board);
  const boardCard = card(board, 0, CARD.board);
  const plateCard = card(board, LAYER.plate - LAYER.board, CARD.plate, "black");
  const cards = [towerCard, baseCard, raysCard, boardCard, plateCard];

  const boardPrint = new Mesh<BufferGeometry>(undefined, boardPress.material);
  const standPrint = new Mesh<BufferGeometry>(undefined, standPress.material);
  const net = new Mesh(strands.geometry, netPress.material);
  net.position.set(0, RIM.y - BOARD_FOOT, -LAYER.board);
  net.renderOrder = NET_ORDER;
  const canvas = new Vector2();
  const measure: Mesh["onBeforeRender"] = (renderer) => { const tall = renderer.getDrawingBufferSize(canvas).y; for (const press of presses) press.size(tall); };
  for (const mesh of [boardPrint, standPrint, net]) mesh.onBeforeRender = measure;
  board.add(boardPrint, net);
  stand.add(standPrint);

  /** Cut a card along an outline and lay its print on it, inside the slope that the scissors press into the edge. */
  const lay = (piece: Piece, outline: readonly Point[], field: Field, z: number, thickness: number, more: Pick<PrintedArea, "raise" | "dots"> & { margin?: number } = {}): PrintedArea => {
    const { raise, dots, margin = Math.min(CARD.slope, thickness * 0.5) } = more;
    const cut = cuttingOf(raise ? outline.map(([x, y]) => [x, raise(y)] as const) : outline);
    piece.recut(cut.shape, { height: cut.height, origin: cut.origin });
    return { outline: inset(outline, margin), z: z + thickness / 2 + 0.004, field, raise, dots };
  };
  const dip = swingOf(17, 0.2);
  const roll = swingOf(21, 0.11);
  const lean = swingOf(12, 0.22);
  const sway = swingOf(19, 0.1);
  let sight = sightFor(undefined);
  let pulled = 0;
  let share = 1;
  let due = 0;
  let stale = true;
  let moving = false;

  /** The ring bends down around the bolts and tips to the side. */
  const turn = { cosDip: 1, sinDip: 0, cosRoll: 1, sinRoll: 0 };
  const bend: Bend = (x, y, z, into) => {
    const deep = z - RIM.hingeZ;
    const high = y * turn.cosDip - deep * turn.sinDip;
    into.x = x * turn.cosRoll - high * turn.sinRoll;
    into.y = high * turn.cosRoll + x * turn.sinRoll;
    into.z = RIM.hingeZ + y * turn.sinDip + deep * turn.cosDip;
  };
  const follow = (): void => {
    turn.cosDip = Math.cos(dip.at); turn.sinDip = Math.sin(dip.at);
    turn.cosRoll = Math.cos(roll.at); turn.sinRoll = Math.sin(roll.at);
    swinging.carry(bend);
  };

  const pose = (): void => {
    const up = Math.min(1, share);
    const late = Math.sin(Math.PI * up) * 0.2;
    fold.rotation.x = (1 - share) * (Math.PI / 2);
    fold.scale.z = Math.max(0.03, up * up);
    board.rotation.set(late + lean.at * 0.5 + sway.at * 0.35, 0, sway.at * 0.6);
    stand.rotation.set(lean.at * 0.16, 0, sway.at * 0.08);
    strands.write(swinging.knots, bend, sight.deep);
  };

  const dress = (palette: Palette, round: number): void => {
    sight = sightFor(stage.rig?.frame);
    const onBoard = (y: number): number => hung(y) + sight.lift - BOARD_FOOT;
    const model = modelFor(round);
    const plan = boardFor(round);
    const legs = standFor(model.slim, model.foot);
    const print = plates.begin();
    if (print) {
      const pens = { board: print.on(FIELD.board), tower: print.on(FIELD.tower), base: print.on(FIELD.base), plate: print.on(FIELD.plate), first: print.on(FIELD.first), second: print.on(FIELD.second) };
      pens.board.draw(() => plan.draw(pens.board));
      pens.tower.draw(() => legs.drawTower(pens.tower));
      pens.base.draw(() => legs.drawBase(pens.base));
      pens.plate.draw(() => drawPlate(pens.plate));
      pens.first.draw(() => pens.first.fill("spot1", box(0, 0, 1, 1), 0));
      pens.second.draw(() => pens.second.fill("spot2", box(0, 0, 1, 1), 0));
      plates.finish();
    }
    boardPrint.geometry.dispose();
    standPrint.geometry.dispose();
    const areas = [
      lay(boardCard, plan.outline, FIELD.board, 0, CARD.board, { raise: onBoard }),
      lay(plateCard, inset(PLATE, -0.006), FIELD.plate, LAYER.plate - LAYER.board, CARD.plate, { raise: onBoard, dots: 0.92 }),
    ];
    raysCard.object.visible = model.rays;
    if (model.rays) {
      const { outline, rays } = burst();
      lay(raysCard, outline, FIELD.first, 0, CARD.board, { raise: onBoard });
      for (const ray of rays) areas.push({ outline: inset(ray.outline, 0.04), z: LAYER.rays - LAYER.board + CARD.board / 2 + 0.004, field: flat(ray.first ? FIELD.first : FIELD.second), raise: onBoard });
    }
    boardPrint.geometry = printedSheet(areas);
    standPrint.geometry = printedSheet([
      lay(towerCard, legs.tower, FIELD.tower, 0, CARD.stand, { margin: 0.004 }),
      lay(baseCard, legs.base, FIELD.base, LAYER.base - LAYER.tower, CARD.stand, { margin: 0.004 }),
    ]);
    boardPress.ink(model.board(palette));
    standPress.ink({ ...model.board(palette), spot2: palette.spot2 });
    netPress.ink(model.ropes(palette));
    swinging.shape({ ...model.net, deep: sight.deep });
    stale = true;
  };

  /** Everything that swings, in fixed steps of stage time. */
  const advance = (seconds: number): void => {
    due = Math.min(due + seconds, 0.12);
    while (due >= PHYSICS) {
      swing(dip, pulled * DIP, PHYSICS);
      swing(roll, 0, PHYSICS);
      swing(lean, pulled * LEAN, PHYSICS);
      swing(sway, 0, PHYSICS);
      due -= PHYSICS;
    }
    if (!lively(dip, pulled * DIP) && !lively(roll, 0) && !lively(lean, pulled * LEAN) && !lively(sway, 0)) {
      settle(dip, pulled * DIP); settle(roll, 0); settle(lean, pulled * LEAN); settle(sway, 0);
      moving = false;
    }
    follow();
  };

  const hoop: Hoop = {
    root,
    dress,
    rise(next) {
      if (next === share) return;
      const before = share;
      share = Math.max(0, next);
      if (share < 0.9) swinging.gather(1, true); else if (before < 0.9 || share >= 0.9) swinging.gather(0, before >= 0.9);
      stale = true;
      /* A page that has just been laid out must not show the hoop as it stood before, not even for one frame. */
      if (Math.abs(share - before) > 0.3) pose();
      if (swinging.busy) stage.wake(0.9);
    },
    swish(power) {
      const amount = Math.min(1, Math.max(0, power));
      if (amount <= 0) return;
      swinging.ball(amount);
      dip.speed += 0.5 * amount;
      moving = true;
      stage.wake(1);
    },
    rattle(power, at) {
      const amount = Math.min(1, Math.max(0, power));
      const [x, z] = [at ? Math.max(-1, Math.min(1, at.x / RIM.radius)) : 0.4, at ? Math.max(-1, Math.min(1, at.z / RIM.radius)) : 0.6];
      const glass = at && at.y > RIM_HEIGHT + 0.12 ? 1.6 : 1;
      dip.speed += amount * (1.9 + z) * 0.9;
      roll.speed -= amount * (x * 2.4 + 0.3);
      sway.speed -= amount * (x * 0.9 + 0.35) * glass;
      lean.speed += amount * 0.5 * glass;
      swinging.shake(amount * 0.75, x, z);
      moving = true;
      stage.wake(1);
    },
    pull(amount) {
      const next = Math.min(1, Math.max(0, amount));
      if (next === pulled) return;
      pulled = next;
      moving = true;
      stage.wake(1);
    },
    update(clock: StageClock) {
      const active = moving || swinging.busy;
      if (active) {
        if (moving) advance(clock.delta);
        swinging.advance(clock.delta);
        stage.wake(0.2);
        stale = true;
      }
      if (stale && (clock.stepped || !active)) { pose(); stale = active; }
    },
    dispose() {
      for (const piece of cards) piece.dispose();
      boardPrint.geometry.dispose();
      standPrint.geometry.dispose();
      strands.dispose();
      for (const thing of [...presses, plates]) thing.dispose();
      root.removeFromParent();
    },
  };
  dress(stage.palette, 4);
  pose();
  return hoop;
};
