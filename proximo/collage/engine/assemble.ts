import { Color, Scene } from "three";
import {
  COVER_PALETTE, paletteFor, type Cast, type Choreographer, type CreateCast, type CreateChoreographer, type CreateFigureFactory, type CreateWorld, type FigureFactory, type Moves,
  type PaperKit, type Palette, type Quality, type Sound, type Stage, type StageContext, type StageEvent, type StageFrame, type StageMood, type StageOptions, type StageProbe, type World,
} from "../contract";
import { createAssets, type DrivenAssets } from "./assets";
import { blankFigures, blankMoves } from "./blank";
import { DrivenClock } from "./clock";
import { build } from "./guard";
import { createLook } from "./look";
import { createLoop, type Loop } from "./loop";
import { createFigures, createMoves } from "./makers";
import { createMeter } from "./meter";
import { createMotions, type DrivenMotions } from "./motions";
import { createPipeline } from "./pipeline";
import { createGovernor, looksWeak, ratioFor, type Governor } from "./quality";
import { createRandom } from "./random";
import { report } from "./report";
import { createRig, type DrivenRig } from "./rig";
import { createScreen, type Screen } from "./screen";
import { listenForTouches } from "./touch";
import { createWarmer } from "./warmer";
import { emptyCast, emptyChoreographer, emptyWorld } from "./still";
import type { PaperStage } from "../paper";

/** What the stage is built from. A lab leaves out what it does not need and gets an empty stand-in for it. */
export interface StageParts {
  paper: (stage: PaperStage) => PaperKit;
  figures?: CreateFigureFactory;
  moves?: () => Moves;
  world?: CreateWorld;
  cast?: CreateCast;
  choreographer?: CreateChoreographer;
}

/** The stage with its insides open, for labs, captures and tests. */
export interface OpenStage extends Stage {
  readonly context: StageContext;
  readonly world: World;
  readonly cast: Cast;
  readonly choreographer: Choreographer;
  readonly clock: DrivenClock;
  readonly motions: DrivenMotions;
  readonly rig: DrivenRig;
  readonly screen: Screen;
  readonly assets: DrivenAssets;
  readonly governor: Governor;
  readonly loop: Loop;
  /** Milliseconds between the last drawn frames, oldest first. */
  gaps(): number[];
  /** Moves the clock on by hand, with `?clock=manual`. */
  advance(ms: number): Promise<void>;
}

/** What a director can tell beyond the contract: to tests, and whether the paper may be touched right now. */
interface Witness { readonly beats?: StageProbe["beats"]; spots?: () => StageProbe["spots"]; touchable?: () => boolean }
/** Optional extras the paper kit offers to the engine. */
interface Tunable { tune?: (quality: Quality) => void; restore?: () => void }

const SEED = 1995;
const READY_LIMIT_MS = 4_000;
/** Milliseconds a frame may spend on drawing ahead: a little while something moves, more while nothing does. */
const WARM_MS = { moving: 2, still: 7 } as const;
/** One live stage per canvas. React mounts twice while developing and the first stage must let go before the second takes over. */
const live = new WeakMap<HTMLCanvasElement, () => void>();

const frameOf = (canvas: HTMLCanvasElement): StageFrame => ({ width: canvas.clientWidth || 390, height: canvas.clientHeight || 844, top: 0, right: 0, bottom: 0, left: 0, keyboard: false });

export function assemble(options: StageOptions, sound: Sound, parts: StageParts, manual: boolean): OpenStage {
  const { canvas } = options;
  live.get(canvas)?.();

  let calm = options.calm;
  let palette: Palette = COVER_PALETTE;
  const mood: StageMood = { secondsLeft: null, heat: 0, paused: true, typing: 0 };
  const clock = new DrivenClock();
  const motions = createMotions(clock);
  const scene = new Scene();
  scene.background = new Color(COVER_PALETTE.night);
  const governor = createGovernor(options.quality, looksWeak());
  const screen = createScreen(canvas, COVER_PALETTE.night, () => { for (const part of [paper, figures, world, cast]) part.restore?.(); loop.wake(2); });
  const look = createLook();
  let wanted = frameOf(canvas);
  const rig = createRig(motions, look, wanted, calm);
  const assets = createAssets(screen);
  assets.onProgress = options.onProgress ?? null;
  const meter = createMeter();
  scene.add(rig.camera);
  const warmer = createWarmer(screen.renderer, scene, rig.camera, () => screen.lost);

  const random = createRandom(SEED);
  const quality = { get quality() { return governor.level.quality; }, get calm() { return calm; } };
  const kit = parts.paper({ renderer: screen.renderer, scene, assets, random, get quality() { return quality.quality; }, get calm() { return quality.calm; } });
  const paper: PaperKit & Tunable = { ...kit, burst: (kind, at, settings) => { loop.wake(3); kit.burst(kind, at, settings); } };
  const figures: FigureFactory = build(() => (parts.figures ?? createFigures)({ renderer: screen.renderer, random, get quality() { return quality.quality; } }), blankFigures, "figures");
  const moves: Moves = build(parts.moves ?? createMoves, blankMoves, "moves");
  const context: StageContext = {
    scene, clock, motions, rig, assets, sound, mood, report, paper, random, figures, moves, renderer: screen.renderer,
    get quality() { return quality.quality; },
    get calm() { return quality.calm; },
    get palette() { return palette; },
    wake: (seconds) => loop.wake(seconds),
    warm: (root) => { loop.wake(1); return warmer.warm(root); },
  };

  const loop: Loop = createLoop({
    manual, meter,
    busy: () => motions.busy || rig.moving || assets.busy,
    life: (share) => { rig.life = share; },
    frame: createPipeline(clock, motions, {
      begin: () => screen.begin(),
      direct: () => choreographer.update(clock),
      parts: () => { world.update(clock); cast.update(clock); paper.update(clock); },
      camera: () => rig.update(clock),
    }),
    draw() { screen.fit(); assets.update(); warmer.update(motions.busy ? WARM_MS.moving : WARM_MS.still); screen.draw(scene, rig.camera); },
    late(gap) { if (governor.frame(gap)) { applyLevel(); paper.tune?.(governor.level.quality); } },
    pump: () => { const loading = assets.busy || warmer.busy; assets.update(); return loading; },
  });

  const applyLevel = (): void => {
    const { width, height } = rig.frame;
    screen.resize(width, height, ratioFor(governor.level, width, height, window.devicePixelRatio || 1));
  };

  const { world, cast, choreographer } = buildParts(context, parts);
  const witness: Witness = choreographer as Choreographer & Witness;
  scene.add(world.root, cast.root);

  const measure = (): void => {
    const [width, height] = [canvas.clientWidth || wanted.width, canvas.clientHeight || wanted.height];
    rig.resize({ ...wanted, width, height });
    applyLevel();
    loop.wake(1);
  };
  const watcher = new ResizeObserver(measure);
  watcher.observe(canvas);
  measure();
  const letGo = listenForTouches({
    canvas, rig, cast, world, sound, wake: (seconds) => loop.wake(seconds), open: () => witness.touchable?.() ?? true, ...(options.onGuess ? { onGuess: options.onGuess } : {}),
  });

  const dress = (event: StageEvent): void => {
    if (event.type === "cover" || event.type === "finale") palette = COVER_PALETTE;
    if (event.type === "open" || event.type === "turn") palette = paletteFor(event.round.index);
  };

  let gone = false;
  const dispose = (): void => {
    if (gone) return;
    gone = true;
    live.delete(canvas);
    loop.dispose();
    watcher.disconnect();
    letGo();
    look.dispose();
    for (const part of [choreographer, cast, world, figures, paper]) part.dispose();
    motions.dispose();
    warmer.dispose();
    assets.dispose();
    scene.clear();
    screen.dispose();
  };
  live.set(canvas, dispose);

  const ready = (async (): Promise<void> => {
    await assets.settled(READY_LIMIT_MS);
    if (!gone) await Promise.race([screen.warm(scene, rig.camera), new Promise<void>((resolve) => { setTimeout(resolve, READY_LIMIT_MS / 2); })]);
    if (!gone) await loop.drawn();
  })();

  loop.start();
  return {
    context, world, cast, choreographer, clock, motions, rig, screen, assets, governor, loop, ready, dispose, gaps: meter.history, advance: (ms) => loop.advance(ms),
    send(event) { dress(event); loop.wake(3); return choreographer.play(event); },
    skip() { loop.wake(3); choreographer.hurry(); },
    resize(frame) { wanted = { ...frame }; measure(); },
    mood(next) { if (next.typing !== undefined && next.typing !== mood.typing) loop.wake(2); Object.assign(mood, next); },
    setCalm(next) { calm = next; rig.setCalm(next); loop.wake(1); },
    probe: () => ({
      drawCalls: screen.counts.calls, triangles: screen.counts.triangles, textures: screen.counts.textures, fps: meter.fps, worstFrameMs: meter.worst,
      quality: governor.level.quality, figures: cast.count, busy: motions.busy || assets.busy, beats: witness.beats ?? [],
      spots: witness.spots?.() ?? { hoop: null, mystery: null, newest: null },
    }),
  };
}

function buildParts(context: StageContext, parts: StageParts): { world: World; cast: Cast; choreographer: Choreographer } {
  const world = parts.world ? build(() => (parts.world as CreateWorld)(context), emptyWorld, "world") : emptyWorld();
  const cast = parts.cast ? build(() => (parts.cast as CreateCast)(context, world), emptyCast, "cast") : emptyCast();
  const choreographer = parts.choreographer ? build(() => (parts.choreographer as CreateChoreographer)(context, world, cast), emptyChoreographer, "director") : emptyChoreographer();
  return { world, cast, choreographer };
}
