import type { Vector3 } from "three";
import type { Cue, StageContext } from "../contract";

/** Exact frames on which something touched, tore or let go. The director cuts, shakes and freezes on them. */
export type CastMoment =
  | "flip" | "snip" | "free"
  | "throw" | "slap" | "tag" | "settle" | "fall"
  | "hit" | "ripped" | "crouch" | "takeoff" | "hang" | "slam" | "swing" | "drop" | "land" | "celebrate"
  | "peel" | "shrug" | "touch";

export interface CastBeat {
  moment: CastMoment;
  /** Where it happens. Belongs to the sender, copy it to keep it. */
  at: Vector3;
  power: number;
  id: string | null;
}

/** What paper, tape, ball and shoes sound like at each contact, with how loud. Crowd, horn and music belong to the director. */
const FOLEY: Partial<Record<CastMoment, readonly (readonly [cue: Cue, power: number])[]>> = {
  flip: [["paper.page", 0.42]],
  snip: [["paper.snip", 0.4]],
  free: [["paper.flutter", 0.3]],
  throw: [["paper.whoosh", 0.5]],
  tag: [["marker.short", 0.3], ["tape.stick", 0.42]],
  fall: [["paper.slap", 0.24]],
  hit: [["paper.slapBig", 1]],
  crouch: [["shoe.squeak", 0.4]],
  takeoff: [["paper.whoosh", 0.55]],
  drop: [["paper.whoosh", 0.3]],
  land: [["paper.slap", 0.8], ["shoe.squeak", 0.35]],
  peel: [["paper.tear", 0.5]],
  shrug: [["paper.rustle", 0.35]],
  touch: [["paper.rustle", 0.3]],
};

export interface Teller {
  /** Say that it happened, and make the sound of it. */
  tell(moment: CastMoment, at: Vector3, power?: number, id?: string | null): void;
  play(cue: Cue, at: Vector3, power: number): void;
  listen(heard: (beat: CastBeat) => void): () => void;
}

export function createTeller(stage: StageContext): Teller {
  const listeners = new Set<(beat: CastBeat) => void>();
  const pan = (at: Vector3): number => {
    const { x } = stage.rig.screenOf(at);
    return Math.min(Math.max(((x / Math.max(stage.rig.frame.width, 1)) * 2 - 1) * 0.7, -0.8), 0.8);
  };
  const play = (cue: Cue, at: Vector3, power: number): void => { if (power > 0.01) stage.sound.play(cue, { power: Math.min(power, 1), pan: pan(at) }); };
  return {
    play,
    tell(moment, at, power = 1, id = null) {
      for (const [cue, loud] of FOLEY[moment] ?? []) play(cue, at, loud * power);
      for (const heard of [...listeners]) heard({ moment, at, power, id });
    },
    listen(heard) { listeners.add(heard); return () => { listeners.delete(heard); }; },
  };
}
