import { Group, Object3D, Scene, type WebGLRenderer } from "three";
import type { Zone } from "@/lib/shared/types";
import {
  COVER_PALETTE, paletteFor, type AnswerView, type Beats, type Choreographer, type Cue, type GuessView, type PaperKit, type Palette, type PickView, type Piece, type RoundView,
  type StageContext, type StageEvent, type StageFrame, type StageMood,
} from "@/collage/contract";
import { createCardCast, createCardWorld } from "@/collage/director/lab/cards";
import { createChoreographer } from "@/collage/director/choreographer";
import { blankFigures } from "@/collage/engine/blank";
import { DrivenClock } from "@/collage/engine/clock";
import { createMotions, type DrivenMotions } from "@/collage/engine/motions";
import { createPipeline } from "@/collage/engine/pipeline";
import { createRandom } from "@/collage/engine/random";
import { createRig, type DrivenRig } from "@/collage/engine/rig";
import { createMoves } from "@/collage/moves";

export const PHONE: StageFrame = { width: 390, height: 844, top: 118, right: 0, bottom: 250, left: 0, keyboard: false };

const sheet = (width: number, height: number): Piece => ({ object: new Object3D(), width, height, print: () => undefined, bend: () => undefined, recut: () => undefined, dispose: () => undefined });
const fakePaper = (bursts: string[]): PaperKit => ({
  piece: ({ width = 1, height }) => sheet(width, height),
  tear: () => ({ object: new Object3D(), progress: () => undefined, dispose: () => undefined }),
  cover: (_, { width, height }) => sheet(width, height),
  tape: (length) => sheet(length, 0.2),
  tag: () => sheet(0.5, 0.3),
  rewrite: () => undefined,
  letters: (word, { size }) => ({ object: new Group(), letters: [...word].map(() => sheet(size * 0.8, size)) }),
  jerseyText: () => { throw new Error("not in this test"); },
  burst: (kind) => { bursts.push(kind); },
  update: () => undefined,
  dispose: () => undefined,
});

export interface Bench {
  readonly stage: StageContext;
  readonly clock: DrivenClock;
  readonly motions: DrivenMotions;
  readonly rig: DrivenRig;
  readonly director: Choreographer & { beats: readonly { beat: string; at: number }[] };
  readonly cues: Cue[];
  readonly bursts: string[];
  readonly troubles: string[];
  /** Real seconds that have passed. */
  readonly time: number;
  mood(next: Partial<StageMood>): void;
  send(event: StageEvent): Beats & { shownAt(): number | null; doneAt(): number | null };
  /** Draws frames for this many real seconds. */
  run(seconds: number): Promise<void>;
  /** Draws frames until this is true, or fails after `limit` seconds. */
  until(ready: () => boolean, limit?: number): Promise<number>;
}

/** The real clock, motions, camera and director, with cards for actors and nothing drawn. */
export function createBench(options: { calm?: boolean; frame?: StageFrame; fps?: number } = {}): Bench {
  const { calm = false, frame = PHONE, fps = 60 } = options;
  const clock = new DrivenClock();
  const motions = createMotions(clock);
  const rig = createRig(motions, { x: 0, y: 0, moving: false, dispose: () => undefined }, frame, calm);
  const cues: Cue[] = [];
  const bursts: string[] = [];
  const troubles: string[] = [];
  const mood: StageMood = { secondsLeft: null, heat: 0, paused: true, typing: 0 };
  let palette: Palette = COVER_PALETTE;
  const stage: StageContext = {
    scene: new Scene(), clock, motions, rig, paper: fakePaper(bursts), mood, calm, quality: "high", random: createRandom(7),
    assets: { texture: () => Promise.resolve(null), json: () => Promise.resolve(null), release: () => undefined, progress: 1 },
    sound: {
      unlock: () => Promise.resolve(), play: (cue) => { cues.push(cue); }, music: () => undefined, tension: () => undefined, setMuted: () => undefined, isMuted: () => true, tap: () => null, dispose: () => undefined,
    },
    get palette() { return palette; },
    renderer: {} as WebGLRenderer, figures: blankFigures(), moves: createMoves(),
    wake: () => undefined, warm: () => Promise.resolve(),
    report: (problem, where) => { troubles.push(`${where}: ${problem instanceof Error ? problem.message : String(problem)}`); },
  };
  const world = createCardWorld(stage);
  const cast = createCardCast(stage);
  const director = createChoreographer(stage, world, cast);
  const frameOf = createPipeline(clock, motions, {
    begin: () => undefined, direct: () => director.update(clock), parts: () => { world.update(clock); cast.update(clock); }, camera: () => rig.update(clock),
  });
  let time = 0;
  const draw = (): Promise<void> => new Promise((resolve) => { time += 1 / fps; frameOf(1 / fps, resolve); });

  return {
    stage, clock, motions, rig, director, cues, bursts, troubles,
    get time() { return time; },
    mood: (next) => { Object.assign(mood, next); },
    send(event) {
      if (event.type === "open" || event.type === "turn") palette = paletteFor(event.round.index);
      const beats = director.play(event);
      let [shown, done]: [number | null, number | null] = [null, null];
      void beats.shown.then(() => { shown = time; });
      void beats.done.then(() => { done = time; });
      return { ...beats, shownAt: () => shown, doneAt: () => done };
    },
    async run(seconds) { for (let left = Math.round(seconds * fps); left > 0; left--) await draw(); },
    async until(ready, limit = 20) {
      const from = time;
      while (!ready()) {
        if (time - from > limit) throw new Error(`still waiting after ${limit} s`);
        await draw();
      }
      return time - from;
    },
  };
}

export const pick = (id: string): PickView => ({ id, name: id, team: "BOS", group: "F" });
export const guess = (id: string, rank: number, zone: Zone, best = true, order = 1): GuessView => ({ ...pick(id), rank, zone, best, order, fits: 0 });
export const round = (index: number, more: Partial<RoundView> = {}): RoundView => ({ index, title: "", guesses: [], hints: [], links: [], chain: [], answer: null, ...more });
export const answer = (id: string, index: number, how: "solved" | "passed" = "solved"): AnswerView => ({
  ...pick(id), round: index, how, points: how === "solved" ? 100 : 0, tier: how === "solved" ? "BUCKET" : null, foresight: 0, links: [],
});
