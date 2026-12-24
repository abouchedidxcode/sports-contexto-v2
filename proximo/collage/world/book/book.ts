import { Group, Matrix4, Vector3 } from "three";
import type { AnswerView, Motion, StageClock, StageContext } from "../../contract";
import { MYSTERY_Z, paletteFor, RIM_HEIGHT } from "../../contract";
import { clamp01, mix, within } from "../../engine/ease";
import { TIMING } from "../../director/timing";
import { createDesk } from "../desk/desk";
import { FREE_Z, HEM, SPINE_Z, WING_X } from "../layout";
import type { Shade } from "../print/shade";
import type { BookState, WorldBeat, WorldMoment } from "../types";
import { createCover, PILE, type Cover } from "../cover/cover";
import { createFinaleSet } from "../finale";
import { Leaf } from "./leaf";
import { COVER_THROW, fallDown, PAGE_THROW, swingUp, throwPage, type Fold } from "./poses";
import { createSpread, type Spread } from "./spread";

/** The round the photo of the seven is taken in. */
const LAST = 7;
/** The motion group of everything the book does. */
export const BOOK = "book";

export interface Book {
  readonly root: Group;
  readonly state: BookState | "none";
  readonly front: Cover;
  /** The spread in play. */
  readonly open: Spread;
  cover(chain: readonly AnswerView[]): Motion;
  unfold(round: number): Motion;
  turn(round: number): Motion;
  finale(chain: readonly AnswerView[]): Motion;
  /** The photographer's button. */
  click(): Motion;
  prepare(round: number): Promise<void>;
  listen(heard: (beat: WorldBeat) => void): () => void;
  carry(x: number, z: number, into: Matrix4): Matrix4;
  update(clock: StageClock): void;
  /** Print again what was lost with the graphics context. */
  restore(): void;
  dispose(): void;
}

/** Something that happens at a share of a movement. */
interface Cue { at: number; moment: WorldMoment; power: number; place: readonly [number, number, number] }

export function createBook(stage: StageContext, shade: Shade): Book {
  const root = new Group();
  root.name = "book";
  const desk = createDesk(shade);
  const spreads = [createSpread(stage, shade, "spread a"), createSpread(stage, shade, "spread b")] as const;
  const back = new Leaf().upright();
  const cover: Cover = createCover(stage, shade);
  const lid = cover.page;
  const set = createFinaleSet(stage, shade);
  root.add(desk.mesh, cover.root, spreads[0].root, spreads[1].root, set.root);
  let front = 0;
  let state: BookState | "none" = "none";
  let running: Motion | null = null;
  let moving = false;
  const fold: Fold = { at: 0, lean: 0, lifted: 0 };
  const ears = new Set<(beat: WorldBeat) => void>();
  const place = new Vector3();

  const here = (): Spread => spreads[front] as Spread;
  const other = (): Spread => spreads[1 - front] as Spread;

  /** One movement, a pure function of its share, so it may be hurried, jumped over or started from anywhere and always ends the same. */
  const perform = (seconds: number, pose: (share: number) => void, cues: readonly Cue[]): Motion => {
    running?.finish();
    let last = -1;
    moving = true;
    const motion = stage.motions.run(stage.calm ? 0 : seconds, (share) => {
      moving = share < 1;
      pose(share);
      for (const cue of cues) if (cue.at > last && cue.at <= share) for (const heard of ears) heard({ moment: cue.moment, at: place.set(...cue.place), power: cue.power });
      last = share;
    }, { group: BOOK });
    running = motion;
    return motion;
  };

  const show = (spread: Spread): void => {
    spread.root.visible = true;
    spread.standing(true);
    spread.walled(true);
    spread.court.moving(false);
    spread.floor.gates.set(0, 0);
    spread.floor.flat();
    spread.against(back);
    spread.court.slide(1);
    spread.court.gloom(0, 0, 0);
    spread.rise(1, 1, 1);
  };
  const ready = (spread: Spread, round: number): void => { void spread.dress(round); spread.hurry(); };

  const unfold = (round: number): Motion => {
    /* After the last page the next chain starts like any other page: this one is turned. */
    if (state === "finale") { state = "open"; return turn(round); }
    const spread = other().round === round && here().round !== round ? ((front = 1 - front), here()) : here();
    if (state !== "cover") { ready(spread, round); other().root.visible = false; cover.put(); state = "open"; return perform(0, () => show(spread), []); }
    ready(spread, round);
    other().root.visible = false;
    state = "open";
    const total = TIMING.open;
    const { half } = cover.plan;
    close(spread, round);
    return perform(total, (share) => {
      const seconds = share * total;
      if (share >= 1) { cover.put(); show(spread); desk.book(WING_X, FREE_Z, 1); return; }
      spread.root.visible = cover.root.visible = true;
      throwPage(lid, share, total, COVER_THROW, fold, cover.corner);
      /* First the cover is off, then the flaps under it open to both sides. */
      const [right, left] = [1 - swingUp(share, 0.3, 0.49), 1 - swingUp(share, 0.35, 0.56)];
      lid.gates.set(-Math.PI * left, -Math.PI * right);
      lid.lift = PILE * (1 - within(share, 0.3, 0.5));
      cover.lift(share);
      lid.settle();
      spread.floor.gates.set(Math.PI * left, Math.PI * right);
      spread.floor.flat();
      spread.against(lid, true);
      spread.court.slide(within(seconds, 0.52, 1.5));
      spread.court.gloom(fold.lean, fold.at, 0.6 * (1 - within(share, 0.45, 0.6)));
      spread.court.moving(true);
      spread.walled(half < WING_X ? left < 1 || right < 1 : fold.at < HEM + 1.5);
      spread.standing(share > 0.3);
      spread.rise(swingUp(seconds, 0.86, 1.18), swingUp(seconds, 0.95, 1.25), swingUp(seconds, 0.98, 1.34));
      desk.book(mix(half, WING_X, clamp01(1 - (left + right) / 2)), FREE_Z, 1);
    }, [
      { at: 0.001, moment: "corner", power: 0.5, place: [4, 0.2, 13] }, { at: 0.08, moment: "lift", power: 0.7, place: [0, 1, 9] },
      { at: 0.49, moment: "flaps", power: 0.6, place: [9, 0, 4] }, { at: 0.47, moment: "upright", power: 1, place: [0, 5, SPINE_Z] },
      { at: 0.44, moment: "band", power: 0.3, place: [0, 0, 10] }, { at: 0.54, moment: "band", power: 0.4, place: [0, 0, 7] }, { at: 0.64, moment: "band", power: 0.5, place: [0, 0, 4] },
      { at: 1.18 / total, moment: "stand", power: 0.7, place: [0, 1, -5] }, { at: 1.25 / total, moment: "board", power: 1, place: [0, RIM_HEIGHT, 0] }, { at: 1.5 / total, moment: "net", power: 0.5, place: [0, RIM_HEIGHT - 0.5, 0] },
    ]);
  };

  const turn = (round: number): Motion => {
    if (state !== "open") return unfold(round);
    running?.finish();
    set.put();
    const [old, next] = [here(), other()];
    if (next.round !== round) void next.dress(round);
    next.hurry();
    old.court.announce(paletteFor(round));
    front = 1 - front;
    const total = TIMING.turn;
    return perform(total, (share) => {
      const seconds = share * total;
      if (share >= 1) { show(next); old.root.visible = false; old.court.moving(false); old.floor.flat(); return; }
      old.root.visible = next.root.visible = true;
      throwPage(old.floor, share, total, PAGE_THROW, fold);
      old.floor.lift = 0.05;
      old.floor.settle();
      old.court.moving(true);
      next.court.moving(true);
      old.standing(seconds < 0.52);
      old.walled(seconds < 0.52);
      old.rise(fallDown(seconds, 0.08, 0.5), fallDown(seconds, 0.04, 0.42), fallDown(seconds, 0.06, 0.46));
      next.floor.flat();
      next.against(old.floor, true);
      next.walled(fold.at < HEM + 1.5);
      next.standing(seconds > 0.45);
      next.rise(swingUp(seconds, 0.86, 1.16), swingUp(seconds, 0.92, 1.25), swingUp(seconds, 0.98, 1.32));
      next.court.slide(within(seconds, 0.3, 1.35));
      next.court.gloom(fold.lean, fold.at, 0.75 * (1 - within(share, 0.52, 0.66)));
    }, [
      { at: 0.001, moment: "corner", power: 0.5, place: [4, 0.2, 13] }, { at: 0.25 / total, moment: "lift", power: 0.8, place: [0, 2, 9] },
      { at: 0.35, moment: "band", power: 0.3, place: [0, 0, 10] }, { at: 0.45, moment: "band", power: 0.4, place: [0, 0, 7] }, { at: 0.55, moment: "band", power: 0.5, place: [0, 0, 4] },
      { at: 1.05 / total, moment: "upright", power: 1, place: [0, 5, SPINE_Z] }, { at: 1.16 / total, moment: "stand", power: 0.7, place: [0, 1, -5] },
      { at: 1.25 / total, moment: "board", power: 1, place: [0, RIM_HEIGHT, 0] }, { at: 1.45 / total, moment: "net", power: 0.5, place: [0, RIM_HEIGHT - 0.5, 0] },
      { at: 1.6 / total, moment: "tape", power: 0.6, place: [0, 0, MYSTERY_Z] },
    ]);
  };

  /** The spread lies folded under the cover, its flaps closed over it. */
  const close = (spread: Spread, round: number): void => {
    const palette = paletteFor(round);
    spread.court.announce(palette, cover.plan.half);
    cover.announce(palette);
    spread.floor.middle = cover.plan.half;
  };

  const lay = (chain: readonly AnswerView[]): Motion => {
    const from = state === "finale" ? "open" : state;
    running?.finish();
    set.put();
    state = "cover";
    cover.dress(chain);
    const spread = here();
    const { half } = cover.plan;
    close(spread, Math.max(1, chain.length + 1));
    return perform(from === "cover" ? 0 : TIMING.cover, (share) => {
      cover.root.visible = true;
      other().root.visible = false;
      if (from === "open" && share < 1) {
        const seconds = share * TIMING.cover;
        const folded = within(share, 0.02, 0.42);
        throwPage(lid, (1 - within(share, 0.12, 0.94)) * 0.52, TIMING.open, COVER_THROW, fold, cover.corner);
        lid.gates.set(-Math.PI * folded, -Math.PI * folded);
        lid.lift = PILE * within(share, 0.2, 0.5);
        cover.lift(1 - share);
        lid.settle();
        spread.floor.gates.set(Math.PI * folded, Math.PI * folded);
        spread.floor.flat();
        spread.against(lid, true);
        spread.rise(fallDown(seconds, 0.04, 0.34), fallDown(seconds, 0, 0.3), fallDown(seconds, 0.02, 0.3));
        spread.standing(share < 0.4);
        spread.walled(half < WING_X ? folded < 1 : fold.at < HEM + 1.5);
        return;
      }
      spread.root.visible = true;
      spread.standing(false);
      spread.walled(false);
      spread.court.moving(false);
      spread.floor.gates.set(Math.PI, Math.PI);
      spread.floor.flat();
      desk.book(half, FREE_Z, clamp01(share));
    }, from === "open" ? [{ at: 0.94, moment: "flat", power: 0.8, place: [0, 0, 4] }] : []);
  };

  const finale = (chain: readonly AnswerView[]): Motion => {
    running?.finish();
    set.dress(chain);
    /* A finished game that is opened again: the magazine opens straight onto its last page. */
    if (state === "cover") { const opening = unfold(LAST); state = "finale"; return opening; }
    if (state !== "open") { ready(here(), LAST); other().root.visible = false; cover.put(); show(here()); desk.book(WING_X, FREE_Z, 1); }
    state = "finale";
    return perform(TIMING.finale, set.pose, []);
  };

  const [right, up, along, origin] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  return {
    root, front: cover,
    get state() { return state; },
    get open() { return here(); },
    cover: lay, unfold, turn, finale,
    click: () => set.click(),
    prepare(round) {
      const spread = state === "open" || state === "finale" ? other() : here();
      return spread.dress(round);
    },
    listen(heard) { ears.add(heard); return () => ears.delete(heard); },
    carry(x, z, into) {
      const page = running && state === "open" ? other().floor : here().floor;
      page.point(x, 0, z, origin, up);
      page.point(x + 0.05, 0, z, right).sub(origin).normalize();
      along.crossVectors(right, up).normalize();
      return into.makeBasis(right, up, along).setPosition(origin);
    },
    update(clock) {
      for (const spread of spreads) spread.update(clock);
      cover.update(clock);
      if (state === "finale") set.update(clock);
      if (state === "cover" && !moving) cover.rest(clock);
    },
    restore() { cover.restore(); set.restore(); },
    dispose() { for (const spread of spreads) spread.dispose(); cover.dispose(); set.dispose(); desk.dispose(); root.removeFromParent(); },
  };
}
