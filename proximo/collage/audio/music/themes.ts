import { beats, tune, type Bar, type Beat } from "./notation";

/** What one chord offers: notes for a chop, and the notes a reward may use without ever clashing. */
export interface Chord {
  readonly chop: readonly number[];
  /** From low to high inside one octave, in C. */
  readonly colours: readonly number[];
}

export interface Kit {
  readonly kick: readonly Beat[];
  readonly snare: readonly Beat[];
  readonly ghost: readonly Beat[];
  readonly hat: readonly Beat[];
  readonly open: readonly Beat[];
  readonly shaker: readonly Beat[];
  readonly conga: readonly Beat[];
  readonly clap: readonly Beat[];
  /** The desk plays along: a slap under the snare, scissors between the hats, a stapler for the rim. */
  readonly slap: readonly Beat[];
  readonly snip: readonly Beat[];
  readonly staple: readonly Beat[];
}

/** One piece of music. Everything is written in C minor and moved to the key of the round. */
export interface Theme {
  readonly chords: readonly Chord[];
  /** When the chords are chopped, one line for each bar. */
  readonly chops: readonly Beat[];
  readonly bass: readonly Bar[];
  /** The tune. The second time round it goes somewhere else. */
  readonly hook: readonly (readonly Bar[])[];
  /** What the guitar says when the tune takes a breath. */
  readonly answer: readonly (readonly Bar[])[];
  readonly horns: readonly Bar[];
  readonly wah: readonly Beat[];
  readonly kit: Kit;
}

const KIT: Kit = {
  kick: beats("9......6..8.....", "9..5...6..8.....", "9......6..8.....", "9......6..8..5.."),
  snare: beats("....9.......9...", "....9.......9...", "....9.......9...", "....9.......9..6"),
  ghost: beats(".........3......", ".........3.....4", ".........3......", ".......3.3....5."),
  hat: beats("8.5.8.5.8.5.8.54", "8.5.8.5.8.548.5.", "8.5.8.5.8.5.8.54", "8.5.8.548.5.8..."),
  open: beats("................", "................", "................", "..............7."),
  shaker: beats("6353635363536353", "6353635363536353", "6353635363536353", "6353635363536353"),
  conga: beats("...4......5..3..", "...4..5.......43", "...4......5..3..", "...4..5...4.5.64"),
  clap: beats("....8.......8...", "....8.......8...", "....8.......8...", "....8.......8..."),
  slap: beats("....7.......8...", "....7.......8...", "....7.......8...", "....7.......8..5"),
  snip: beats("..........6...4.", "......5.......4.", "..........6...4.", "......5........."),
  staple: beats("................", "...........4....", "................", ".......5........"),
};

/** The big one: three steps down, a breath, three steps up, and the last time it bends away. */
export const STAIRS: Theme = {
  chords: [
    { chop: [51, 55, 58, 62], colours: [0, 3, 7, 10] },
    { chop: [51, 55, 57, 62], colours: [0, 3, 5, 9] },
    { chop: [51, 55, 58, 60], colours: [0, 3, 7, 8] },
    { chop: [53, 59, 63, 67], colours: [2, 5, 7, 11] },
  ],
  chops: beats("8.........6.....", "8.....5...6.....", "8.........6.....", "8.....6.....7..."),
  bass: tune(
    `C2:3 C2:1? .:3 G1:1 Bb1:2 C2:4 Eb2:1 E2:1 | F2:3 F2:1? .:3 C2:1 Eb2:2 F2:4 Bb1:1 A1:1 |
     Ab1:3 Ab1:1? .:3 Eb2:1 C2:2 Ab1:4 Bb1:1 Ab1:1 | G1:3 G1:1? .:3 D2:1 F2:2 B1:4 G1:1 B1:1`,
  ),
  hook: [
    tune("Eb5:3! D5:3 C5:2 .:2 G4:2 Bb4:2 C5:2 | D5:7! .:9 | Eb5:3! D5:3 C5:2 .:2 G4:2 Bb4:2 C5:2 | Eb5:3 D5:3 B4:6! .:4"),
    tune("Eb5:3! D5:3 C5:2 .:2 G4:2 Bb4:2 C5:2 | D5:4! F5:3 Eb5:3 D5:2 .:4 | G5:3! F5:3 Eb5:2 .:2 C5:2 D5:2 Eb5:2 | D5:3 Eb5:1 D5:2 B4:4 G4:4 .:2"),
  ],
  answer: [
    tune(".:16 | .:8 A4:2~ C5:1 A4:1 G4:2 F4:1 Eb4:1 | .:16 | .:12 Bb4:1~ Ab4:1 G4:1 F4:1"),
    tune(".:16 | .:12 C5:1 A4:1 G4:1 F4:1 | .:16 | .:10 F4:1 G4:1 Bb4:2~ G4:1 F4:1"),
  ],
  horns: tune(".:16 | .:14 A4+Eb5+G5:1 .:1 | .:16 | .:12 F4+B4+Eb5:1 .:1 F4+B4+Eb5:2!"),
  wah: beats("..5...4...3..5..", "..5...4...3..54.", "..5...4...3..5..", "..5...4..54..5.4"),
  kit: KIT,
};

/** The street one: a low guitar line that walks round the block, with the piano answering above it. */
export const BLOCK: Theme = {
  chords: [
    { chop: [51, 55, 58, 62], colours: [0, 3, 7, 10] },
    { chop: [50, 53, 58, 60], colours: [2, 5, 7, 10] },
    { chop: [51, 55, 58, 60], colours: [0, 3, 7, 8] },
    { chop: [53, 57, 60, 63], colours: [0, 3, 5, 9] },
  ],
  chops: beats("7.....5.........", "7.........6.....", "7.....5.........", "7.........6..5.."),
  bass: tune(
    `C2:2 .:1 C2:1? Eb2:2 C2:2 .:2 G1:2 Bb1:2 B1:2 | Bb1:2 .:1 Bb1:1? D2:2 Bb1:2 .:2 F1:2 G1:2 A1:2 |
     Ab1:2 .:1 Ab1:1? C2:2 Ab1:2 .:2 Eb2:2 C2:2 Bb1:2 | F1:2 .:1 F1:1? A1:2 C2:2 .:2 D2:2 Eb2:2 D2:2`,
  ),
  hook: [
    tune("G4:2! C5:2 Eb5:1 C5:3 .:2 Bb4:1 C5:1 G4:4 | F4:2! Bb4:2 D5:1 Bb4:3 .:2 G4:1 Bb4:1 F4:4 | Eb4:2! Ab4:2 C5:1 Ab4:3 .:2 G4:1 Ab4:1 Eb5:4 | D5:2! C5:2 A4:2 F4:2 .:8"),
    tune("G4:2! C5:2 Eb5:1 C5:3 .:2 Eb5:1 F5:1 G5:4 | F5:2! D5:2 Bb4:1 D5:3 .:2 C5:1 Bb4:1 G4:4 | C5:2! Eb5:2 G5:1 Eb5:3 .:2 D5:1 Eb5:1 C5:4 | A4:2 C5:2 F5:4! .:8"),
  ],
  answer: [
    tune(".:16 | .:16 | .:16 | .:8 C5:1 A4:1 C5:2 Eb5:1 C5:1 A4:2"),
    tune(".:16 | .:16 | .:16 | .:8 F4:1 A4:1 C5:1 Eb5:3 D5:2"),
  ],
  horns: tune("G4+Bb4+Eb5:1! .:15 | .:14 F4+Bb4+D5:1 .:1 | Eb4+Ab4+C5:1! .:15 | .:8 F4+A4+Eb5:1 .:2 F4+A4+Eb5:1 .:4"),
  wah: beats("..5..4....3..5..", "..5..4....3..5.4", "..5..4....3..5..", "..5..4...54..5.."),
  kit: {
    ...KIT,
    kick: beats("9.....7...8.....", "9.5...7...8.....", "9.....7...8.....", "9.....7..5..5..."),
    ghost: beats(".......3.......4", ".........3......", ".......3.......4", ".......3.....4.5"),
  },
};

export const THEMES = { stairs: STAIRS, block: BLOCK } as const;
export type ThemeName = keyof typeof THEMES;
