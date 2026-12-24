import { rmSync } from "node:fs";
import { Session, type OpenOptions } from "./browser";
import type { Scenario } from "./options";
import { Player } from "./player";
import { brightness, readFrames } from "./picture";
import { Recorder } from "./recorder";
import { makeFilm, syncOf, type Film, type Sync } from "./film";
import { proveSync, type Proof } from "./proof";
import { LISTENER } from "./sound";
import type { Run } from "./stamp";
import { momentsOf, paceOf, type Moment, type Pace } from "./timeline";
import { joined, type Sighting } from "./witness";

export interface Take {
  run: Run;
  scenario: Scenario;
  player: Player;
  sight: Sighting;
  moments: Moment[];
  problems: string[];
  /** What stopped the take early, if anything did. */
  stopped: string | null;
}

export interface Filmed extends Take {
  film: string;
  recorder: Recorder;
  /** Milliseconds since the epoch of the film's first picture. */
  from: number;
  to: number;
  made: Film;
  sync: Sync | null;
  /** The slate read back out of a finished film made the same way. */
  proof: Proof | null;
  pace: Pace;
}

/** Plays a scenario without filming it. */
export async function play(run: Run, scenario: Scenario, options: OpenOptions, extras: { still?: (session: Session, name: string) => Promise<void> } = {}): Promise<Take & { session: Session }> {
  const session = await Session.open({ ...options, firstVisit: options.firstVisit ?? scenario.firstVisit });
  const player = new Player(session, { seed: scenario.seed, ...(extras.still ? { still: (name) => (extras.still as NonNullable<typeof extras.still>)(session, name) } : {}) });
  await player.deal(scenario.lines);
  let stopped: string | null = null;
  try { await player.start(); await player.play(scenario.lines); } catch (problem) { stopped = problem instanceof Error ? problem.message : String(problem); await player.collect(); }
  const sight = joined(player.sightings);
  return { run, scenario, player, sight, moments: momentsOf(sight, player.marks), problems: session.problems, stopped, session };
}

/** Plays a scenario in real time with camera and microphone on, then joins both into one film. */
export async function film(run: Run, scenario: Scenario, options: OpenOptions, name: string): Promise<Filmed> {
  const session = await Session.open({ ...options, recording: true, firstVisit: options.firstVisit ?? scenario.firstVisit, before: [LISTENER, ...(options.before ?? [])] });
  const recorder = new Recorder(session, run.file(`${name}.pictures`));
  const player = new Player(session, { seed: scenario.seed, leaving: () => recorder.saveSound() });
  let stopped: string | null = null;
  let from = Date.now();
  try {
    await player.deal(scenario.lines);
    await recorder.start();
    from = Date.now();
    await player.start();
    await player.play(scenario.lines);
  } catch (problem) {
    stopped = problem instanceof Error ? problem.message : String(problem);
    await player.collect();
  }
  const to = Date.now();
  await recorder.slate();
  await recorder.stop();
  const problems = session.problems;
  await session.close();

  const { device } = options;
  const near = recorder.frames.flatMap((frame, index) => (recorder.slates.some((slate) => frame.at > slate.at - 20 && frame.at < slate.at + 300) ? [index] : []));
  const pictures = readFrames(recorder.file, near.map((index) => recorder.frames[index] as (typeof recorder.frames)[number]));
  const light = new Map(await Promise.all(near.map(async (index, at) => [index, await brightness(pictures[at] as Buffer)] as const)));
  const sync = syncOf(recorder.frames, light, recorder.tapes, recorder.slates);
  const sight = joined(player.sightings);
  const file = run.file(`${name}.mp4`);
  const shared = { pictures: recorder.file, frames: recorder.frames, tapes: recorder.tapes, shiftMs: sync?.shiftMs ?? 0, width: device.width * device.scale, height: device.height * device.scale };
  const made = await makeFilm({ ...shared, from, to, out: file, note: run.caption });
  const first = recorder.slates[0];
  let proof: Proof | null = null;
  if (first?.clicked) {
    const slate = run.file("proof", "slate.mp4");
    await makeFilm({ ...shared, from: first.at - 300, to: first.at + 1500, out: slate, note: "flash and click, end of the take" });
    proof = await proveSync(slate);
  }
  const pace = paceOf(sight.frames, from, to);
  return { run, scenario, player, sight, moments: momentsOf(sight, player.marks), problems, stopped, film: file, recorder, from, to, made, sync, proof, pace };
}

export const dropPictures = (take: Filmed): void => rmSync(take.recorder.file, { force: true });
