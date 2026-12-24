import { Group } from "three";
import { paletteFor, type Crowd, type CrowdMood, type Hoop, type StageClock, type StageContext } from "../../contract";
import { createCrowd } from "../../crowd";
import { build } from "../../engine/guard";
import { createHoop } from "../../hoop";
import { createArena, type Arena } from "../arena";
import { createCourt, type Court } from "../court/court";
import type { Shade } from "../print/shade";
import { emptyArena, emptyCrowd, emptyHoop } from "./empty";
import { Leaf } from "./leaf";

/** One opened double page with everything that stands on it. There are two, so the next one is finished before the page lifts. */
export interface Spread {
  readonly root: Group;
  readonly court: Court;
  readonly arena: Arena;
  readonly hoop: Hoop;
  readonly crowd: Crowd;
  /** The page it lies on. */
  readonly floor: Leaf;
  /** Which round it shows, 0 when it is blank. */
  readonly round: number;
  /** Draw this round, a little every frame. Settles when all of it was on the graphics card once. */
  dress(round: number): Promise<void>;
  /** Finish at once, whatever it costs. */
  hurry(): void;
  /** Stand in front of this page. `short` while it moves: the black paper then ends at the hem. */
  against(wall: Leaf, short?: boolean): void;
  /** Pop-ups, 0 flat to 1 standing: the stands, the hoop, the people. */
  rise(stands: number, hoop: number, people: number): void;
  /** Hoop and people. They are not drawn while a page covers them. */
  standing(visible: boolean): void;
  /** The wall and everything that stands in front of it. */
  walled(visible: boolean): void;
  mood(mood: CrowdMood, power?: number): void;
  heat(level: number): void;
  update(clock: StageClock): void;
  dispose(): void;
}

export function createSpread(stage: StageContext, shade: Shade, name: string): Spread {
  const root = new Group();
  root.name = name;
  root.visible = false;
  const pops = new Group();
  const walls = new Group();
  const floor = new Leaf();
  const court = createCourt(shade);
  const arena = build(() => createArena(stage, shade), emptyArena, `${name} arena`);
  const hoop = build(() => createHoop(stage), emptyHoop, `${name} hoop`);
  const crowd = build(() => createCrowd(stage), emptyCrowd, `${name} crowd`);
  court.bind(floor);
  pops.add(hoop.root, crowd.root);
  walls.add(arena.root);
  root.add(court.mesh, walls, pops);
  let round = 0;
  /** What is left to do for the round that is being drawn, one piece a frame. */
  let work: (() => void)[] = [];
  let settle: () => void = () => undefined;
  let done: Promise<void> = Promise.resolve();
  let warmed = true;

  const begin = (next: number): void => {
    settle();
    round = next;
    warmed = false;
    const palette = paletteFor(next);
    work = [
      () => court.dress(palette, next),
      () => arena.dress(palette, next),
      () => hoop.dress(palette, next),
      () => crowd.dress(palette, next),
    ];
    done = new Promise((resolve) => { settle = resolve; });
  };
  const warm = (): void => {
    warmed = true;
    const release = settle;
    void stage.warm(root).then(release, release);
  };

  return {
    root, court, arena, hoop, crowd, floor,
    get round() { return round; },
    dress(next) { if (next !== round) begin(next); return done; },
    hurry() {
      for (const piece of work.splice(0)) piece();
      arena.hurry();
      warmed = true;
      settle();
    },
    against(wall, short = false) { arena.bind(floor, short ? { ...wall, uniforms: wall.short.uniforms } as Leaf : wall); },
    rise(stands, board, people) { arena.rise(stands); hoop.rise(board); crowd.rise(people); },
    standing(visible) { pops.visible = visible; },
    walled(visible) { walls.visible = visible; },
    mood: (mood, power) => crowd.mood(mood, power),
    heat(level) { court.heat(level); arena.heat(level); crowd.heat(level); },
    update(clock) {
      const piece = work.shift();
      if (piece) piece();
      arena.update(clock);
      if (!warmed && work.length === 0 && arena.ready) warm();
      if (!root.visible) return;
      court.update(clock);
      if (!pops.visible) return;
      hoop.update(clock);
      crowd.update(clock);
    },
    dispose() { settle(); court.dispose(); arena.dispose(); hoop.dispose(); crowd.dispose(); root.removeFromParent(); },
  };
}
