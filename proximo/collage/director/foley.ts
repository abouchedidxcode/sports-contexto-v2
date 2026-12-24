import type { Cue } from "../contract";
import type { Show } from "./show";

interface Sound { cue: Cue; power: number; kick?: number }

/** What the book sounds like, moment by moment. The cast makes its own sounds, so a slap or a rip is never heard twice. */
const BOOK: Readonly<Record<string, Sound>> = {
  corner: { cue: "paper.rustle", power: 0.5 },
  lift: { cue: "paper.page", power: 0.9 },
  flaps: { cue: "paper.unfold", power: 0.8 },
  land: { cue: "paper.slapBig", power: 0.6 },
  upright: { cue: "paper.slapBig", power: 0.8, kick: 0.22 },
  band: { cue: "paper.slap", power: 0.3 },
  stand: { cue: "paper.flutter", power: 0.4 },
  board: { cue: "ball.board", power: 0.6, kick: 0.3 },
  net: { cue: "ball.swish", power: 0.35 },
  tape: { cue: "tape.stick", power: 0.7 },
  shut: { cue: "stamp", power: 1, kick: 0.5 },
};

/** Gives every moment of the book its sound on the exact frame. Feed it what the world tells. */
export function scoreTheBook(show: Show): (moment: string, power: number, x: number) => void {
  return (moment, power, x) => {
    const sound = BOOK[moment];
    if (!sound) return;
    show.cue(sound.cue, { power: sound.power * (0.5 + Math.min(power, 1) * 0.5), pan: Math.max(-0.7, Math.min(0.7, x / 8)) });
    if (sound.kick && !show.tempo.rushing) show.stage.rig.kick(sound.kick);
  };
}
