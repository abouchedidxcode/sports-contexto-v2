import type { Beats, Stage, StageEvent, StageFrame, StageMood, StageProbe } from "../contract";

interface Waiting { event: StageEvent; shown: () => void; done: () => void }

/** Longest the game waits for the stage. A bug or a slow phone may cost a picture, never the round. */
const SHOWN_LIMIT_MS = 5_000;
const DONE_LIMIT_MS = 12_000;

const within = (work: Promise<void>, ms: number): Promise<void> => new Promise((resolve) => {
  const timer = window.setTimeout(resolve, ms);
  work.catch(() => undefined).finally(() => { window.clearTimeout(timer); resolve(); });
});

const EMPTY_PROBE: StageProbe = { drawCalls: 0, triangles: 0, textures: 0, fps: 0, worstFrameMs: 0, quality: "low", figures: 0, busy: false };

/**
 * Stands in for the 3D stage while it loads and if it cannot run at all. Events sent early are kept and replayed. Every beat settles,
 * so the interface can never be left waiting on a picture.
 */
export function createStageProxy(load: () => Promise<Stage>): Stage {
  let real: Stage | null = null;
  let gone = false;
  let failed = false;
  let frame: StageFrame | null = null;
  let mood: Partial<StageMood> = {};
  const waiting: Waiting[] = [];

  const play = (event: StageEvent): Beats => {
    try {
      const beats = (real as Stage).send(event);
      return { shown: within(beats.shown, SHOWN_LIMIT_MS), done: within(beats.done, DONE_LIMIT_MS) };
    } catch (error) {
      reportStageError(error);
      return { shown: Promise.resolve(), done: Promise.resolve() };
    }
  };

  const ready = load().then((stage) => {
    if (gone) { stage.dispose(); return undefined; }
    real = stage;
    if (frame) stage.resize(frame);
    stage.mood(mood);
    for (const item of waiting.splice(0)) {
      const beats = play(item.event);
      void beats.shown.then(item.shown);
      void beats.done.then(item.done);
    }
    return stage.ready;
  }).catch((error: unknown) => {
    failed = true;
    reportStageError(error);
    for (const item of waiting.splice(0)) { item.shown(); item.done(); }
  });

  return {
    ready,
    send(event) {
      if (real) return play(event);
      if (failed) return { shown: Promise.resolve(), done: Promise.resolve() };
      let shown: () => void = () => undefined;
      let done: () => void = () => undefined;
      const beats: Beats = { shown: new Promise((resolve) => { shown = resolve; }), done: new Promise((resolve) => { done = resolve; }) };
      waiting.push({ event, shown, done });
      return { shown: within(beats.shown, SHOWN_LIMIT_MS), done: within(beats.done, DONE_LIMIT_MS) };
    },
    skip: () => real?.skip(),
    resize: (next) => { frame = next; real?.resize(next); },
    mood: (next) => { mood = { ...mood, ...next }; real?.mood(next); },
    setCalm: (calm) => real?.setCalm(calm),
    probe: () => real?.probe() ?? EMPTY_PROBE,
    dispose: () => { gone = true; real?.dispose(); real = null; },
  };
}

/** Surfaces stage trouble to the browser's error reporting without stopping the game. */
export function reportStageError(error: unknown): void {
  if (typeof window !== "undefined" && typeof window.reportError === "function") window.reportError(error);
}
