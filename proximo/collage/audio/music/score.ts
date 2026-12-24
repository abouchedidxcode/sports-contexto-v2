import type { Band, Drum } from "./band";
import { STEPS, type Bar, type Note } from "./notation";
import type { RoundMusic } from "./rounds";
import { leadOf, mixOf, SECTIONS, type Block, type Mix, type SectionName } from "./sections";
import { THEMES } from "./themes";

/** The second of two sixteenths comes this much late, as a share of a sixteenth. It is what makes heads nod. */
const SWING = 0.17;

/** Moves a pitch by whole octaves until it sits where an instrument sounds best. */
export function fold(pitch: number, low: number, high: number): number {
  let moved = pitch;
  while (moved < low) moved += 12;
  while (moved > high) moved -= 12;
  return moved;
}

export const sixteenth = (tempo: number): number => 15 / tempo;
export const timeOf = (origin: number, tempo: number, step: number): number => origin + (step + (step % 2 ? SWING : 0)) * sixteenth(tempo);

export interface Place { round: RoundMusic; section: SectionName; block: Block; /** Counted from the start of the song. */ step: number; at: number }

const notesAt = (bar: Bar | undefined, spot: number): readonly Note[] => bar?.filter((note) => note.step === spot) ?? [];

/** Everything that happens on one sixteenth of a groove. */
export function playStep(band: Band, { round, section: name, block, step, at }: Place): void {
  const section = SECTIONS[name];
  const theme = THEMES[round.theme];
  const [spot, bar] = [step % STEPS, Math.floor(step / STEPS)];
  const four = bar % 4;
  const time = Math.floor(bar / 4) % 2;
  const mix = mixOf(section, block, round);
  const long = (steps: number): number => steps * sixteenth(round.tempo);
  const hard = (force: number, much: number): number => force * (0.55 + 0.45 * much) * section.heat;

  const drum = (what: Drum, who: keyof Mix, beats: readonly (readonly number[])[]): void => {
    const force = beats[four]?.[spot] ?? 0;
    const much = mix[who];
    if (force > 0 && much > 0) band.hit(what, at, hard(force, much));
  };
  const { kit } = theme;
  drum("kick", "kick", kit.kick);
  drum("snare", "snare", kit.snare);
  drum("ghost", "ghost", kit.ghost);
  drum("hat", "hat", kit.hat);
  drum("open", "open", kit.open);
  drum("shaker", "shaker", kit.shaker);
  drum("conga", "conga", kit.conga);
  drum("clap", "clap", kit.clap);
  drum("wah", "wah", theme.wah);
  drum("slap", "paper", kit.slap);
  drum("snip", "paper", kit.snip);
  drum("staple", "paper", kit.staple);

  if (mix.bass > 0) for (const note of notesAt(theme.bass[four], spot)) for (const pitch of note.pitches) band.note("bass", fold(pitch + round.key, 28, 45), at, hard(note.force, mix.bass) * 1.15, long(note.length) * 0.96, note.slide);

  const chop = theme.chops[four]?.[spot] ?? 0;
  if (chop > 0 && mix.chops > 0) {
    const next = theme.chops[four]?.findIndex((force, i) => i > spot && force > 0) ?? -1;
    const length = long(Math.min((next < 0 ? STEPS : next) - spot, 6) - 0.4);
    theme.chords[four]?.chop.forEach((pitch, i) => band.note("piano", pitch + round.key, at + i * 0.004, hard(chop, mix.chops) * 0.62, length));
  }

  const lead = leadOf(round, block);
  if (mix.hook > 0) for (const note of notesAt(theme.hook[time]?.[four], spot)) playLead(band, lead, note, round.key, at, hard(note.force, mix.hook), long(note.length), mix.hook > 0.8);
  if (mix.answer > 0) for (const note of notesAt(theme.answer[time]?.[four], spot)) {
    const who = lead === "guitar" ? "piano" : "guitar";
    for (const pitch of note.pitches) band.note(who, fold(pitch + round.key + (who === "piano" ? 12 : 0), 58, 86), at, hard(note.force, mix.answer) * 0.92, long(note.length) + 0.05, note.slide);
  }
  if (mix.horns > 0) for (const note of notesAt(theme.horns[four], spot)) for (const pitch of note.pitches) band.note("horns", fold(pitch + round.key, 56, 77), at, hard(note.force, mix.horns), long(note.length));
}

function playLead(band: Band, lead: RoundMusic["lead"], note: Note, key: number, at: number, force: number, length: number, proud: boolean): void {
  for (const pitch of note.pitches) {
    if (lead === "guitar") band.note("guitar", fold(pitch + key - 12, 55, 82), at, force, length + 0.08, note.slide);
    else {
      const top = fold(pitch + key, 65, 88);
      band.note("piano", top, at, force, length + 0.1, note.slide);
      if (proud) band.note("piano", top - 12, at + 0.003, force * 0.6, length + 0.05);
      if (lead === "horns") band.note("horns", fold(top - 12, 55, 76), at, force * 0.9, length);
    }
  }
}

/** The last five seconds: two beats a second, locked to the clock. A low line that climbs, a kit that gets impatient. */
const CLIMB = [36, 36, 39, 36, 41, 36, 39, 36, 41, 36, 42, 36, 43, 36, 42, 41, 44, 43, 42, 43] as const;
export const PULSE_TEMPO = 120;
export function playPulse(band: Band, key: number, step: number, at: number): void {
  const heat = Math.min(1, 0.45 + step / 70);
  const quarter = sixteenth(PULSE_TEMPO) * 4;
  if (step % 4 === 0) band.hit("kick", at, 0.55 + heat * 0.4);
  if (step % 2 === 0) {
    const pitch = CLIMB[(step / 2) % CLIMB.length] ?? 36;
    const force = (step % 4 === 0 ? 0.9 : 0.68) * heat;
    band.note("bass", fold(pitch + key, 28, 47), at, force, quarter * 0.42);
    band.note("piano", fold(pitch + key + 12, 40, 58), at, force * 0.8, quarter * 0.36);
    band.hit("hat", at, 0.4 + heat * 0.5);
  } else if (step > 15) band.hit("hat", at, heat * 0.55);
  if (step > 31 && step % 4 !== 0) band.hit("ghost", at, heat * 0.8);
}
