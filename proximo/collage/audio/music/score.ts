import type { Band, Drum } from "./band";
import { STEPS, type Bar, type Note } from "./notation";
import type { RoundMusic } from "./rounds";
import { leadOf, mixOf, SECTIONS, type Block, type Mix, type SectionName } from "./sections";
import { THEMES, type ThemeName } from "./themes";

/** The second of two sixteenths comes this much late, as a share of a sixteenth. It is what makes heads nod. */
const SWING = 0.17;

/** Moves a pitch by whole octaves until it sits where an instrument sounds best. */
export function fold(pitch: number, low: number, high: number): number {
  let moved = pitch;
  while (moved < low) moved += 12;
  while (moved > high) moved -= 12;
  return moved;
}

const topOf = (note: Note): number => Math.max(...note.pitches);
/** Where a tune lies on average. A tune moves by octaves as a whole, or its shape would break. */
const MIDDLES = Object.fromEntries(Object.entries(THEMES).map(([name, { hook }]) => {
  const tops = hook.flat(2).map(topOf);
  return [name, tops.reduce((sum, top) => sum + top, 0) / tops.length];
})) as Record<ThemeName, number>;
/** The register in which each lead speaks up, and in which it hums. */
const REGISTERS = { guitar: { proud: 61, calm: 61 }, piano: { proud: 72, calm: 65 } } as const;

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
    if (force > 0 && much > 0) band.hit(what, at, hard(force, much) * section.kit);
  };
  const { kit } = theme;
  /* The last beat of every eighth bar: a hand on the record, and only the needle is left. */
  const held = section.breaks && time === 1 && four === 3 && spot >= 12;
  if (held) { if (spot === 12) band.hit("scratch", at, 0.8 * section.heat, 2); return; }
  drum("kick", "kick", kit.kick);
  drum("snare", "snare", kit.snare);
  drum("ghost", "ghost", kit.ghost);
  drum("hat", "hat", kit.hat);
  drum("open", "open", kit.open);
  drum("shaker", "shaker", kit.shaker);
  drum("conga", "conga", kit.conga);
  drum("clap", "clap", kit.clap);
  drum("scratch", "scratch", kit.scratch);
  drum("wah", "wah", theme.wah);
  drum("slap", "paper", kit.slap);
  drum("snip", "paper", kit.snip);
  drum("staple", "paper", kit.staple);

  if (mix.bass > 0) for (const note of notesAt(theme.bass[four], spot)) for (const pitch of note.pitches) band.note("bass", fold(pitch + round.key, 28, 45), at, hard(note.force, mix.bass) * 1.15, long(note.length) * 0.96, note.slide);
  if (mix.keys > 0) for (const note of notesAt(theme.keys[four], spot)) note.pitches.forEach((pitch, i) => {
    band.note("piano", pitch + round.key, at + i * 0.005, hard(note.force, mix.keys) * 0.72, long(note.length) + 0.03);
  });

  const lead = leadOf(round, block);
  if (mix.hook > 0) for (const note of notesAt(theme.hook[time]?.[four], spot)) playLead(band, lead, round, note, at, hard(note.force, mix.hook), long(note.length), mix.hook > 0.8 && !section.calm);
  if (mix.answer > 0) for (const note of notesAt(theme.answer[time]?.[four], spot)) {
    const who = lead === "piano" ? "guitar" : "piano";
    note.pitches.forEach((pitch, i) => band.note(who, pitch + round.key, at + i * 0.006, hard(note.force, mix.answer) * 0.85, long(note.length) + 0.05, note.slide));
  }
  if (mix.horns > 0) for (const note of notesAt(theme.horns[four], spot)) {
    const move = fold(topOf(note) + round.key, 64, 78) - topOf(note);
    for (const pitch of note.pitches) band.note("horns", pitch + move, at, hard(note.force, mix.horns), long(note.length));
  }
}

function playLead(band: Band, lead: RoundMusic["lead"], round: RoundMusic, note: Note, at: number, force: number, length: number, proud: boolean): void {
  const who = lead === "piano" ? "piano" : "guitar";
  const register = REGISTERS[who][proud ? "proud" : "calm"];
  const move = round.key + 12 * Math.round((register - MIDDLES[round.theme] - round.key) / 12);
  const top = topOf(note);
  note.pitches.forEach((pitch, i) => {
    if (pitch !== top && !proud) return;
    band.note(who, pitch + move, at + (note.pitches.length - 1 - i) * -0.009, force * (pitch === top ? 1 : 0.74), length + 0.1, note.slide);
  });
  if (who === "piano" && proud) band.note("piano", top + move - 12, at, force * 0.72, length + 0.05);
  if (lead === "horns") band.note("horns", fold(top + move, 60, 75), at, force * 0.8, length);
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
