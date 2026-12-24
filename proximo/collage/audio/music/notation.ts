/**
 * Music as text, one bar between two lines, sixteen steps to a bar.
 *
 *   tune("Eb5:3 D5:3 C5:2 .:2 G4:2 Bb4:2 C5:2 | D5:6 .:10")   notes with their length in steps, a dot is a rest
 *   Endings: "!" louder, "?" softer, "~" slides in from just below, "+" several notes at once as in G3+Bb3+D4:4
 *   beat("9...6.7.9...6..3")                                    one figure for each step, 1 to 9 is how hard, a dot is nothing
 */
export interface Note {
  readonly step: number;
  readonly pitches: readonly number[];
  readonly length: number;
  /** 0 to 1. */
  readonly force: number;
  readonly slide: boolean;
}
export type Bar = readonly Note[];

export const STEPS = 16;
const LETTERS: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NOTE = /^([A-G])(b|#)?(-?\d)$/;
const PIECE = /^([^:]+):(\d+)([!?~]*)$/;

/** C4 is 60. */
export function pitchOf(name: string): number {
  const found = NOTE.exec(name);
  if (!found) throw new Error(`Not a note: ${name}`);
  const [, letter = "C", sign, octave = "4"] = found;
  return (LETTERS[letter] ?? 0) + (sign === "b" ? -1 : sign === "#" ? 1 : 0) + (Number(octave) + 1) * 12;
}

function bar(text: string): Bar {
  const notes: Note[] = [];
  let step = 0;
  for (const piece of text.trim().split(/\s+/)) {
    const found = PIECE.exec(piece);
    if (!found) throw new Error(`Cannot read "${piece}"`);
    const [, name = ".", long = "1", signs = ""] = found;
    const length = Number(long);
    if (name !== ".") {
      const force = signs.includes("!") ? 0.95 : signs.includes("?") ? 0.5 : 0.75;
      notes.push({ step, length, force, pitches: name.split("+").map(pitchOf), slide: signs.includes("~") });
    }
    step += length;
  }
  if (step !== STEPS) throw new Error(`A bar has ${STEPS} steps, this one has ${step}: ${text}`);
  return notes;
}

export const tune = (text: string): readonly Bar[] => text.split("|").map(bar);

/** How hard each of the sixteen steps is hit, 0 to 1. */
export type Beat = readonly number[];
export function beat(text: string): Beat {
  if (text.length !== STEPS) throw new Error(`A beat has ${STEPS} steps, this one has ${text.length}: ${text}`);
  return [...text].map((mark) => (mark === "." ? 0 : Number(mark) / 9));
}
export const beats = (...texts: readonly string[]): readonly Beat[] => texts.map(beat);
