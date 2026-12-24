import { beats, tune, type Bar, type Beat } from "./notation";

/** What a chord is made of. Rewards are played with its notes, so they always belong to the tune. */
export interface Chord {
  /** The lowest note, for the bass. */
  readonly root: number;
  readonly notes: readonly number[];
  /** Notes that fit on top, from low to high inside one octave, counted from C. */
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
  readonly scratch: readonly Beat[];
  /** The desk plays along: a slap under the snare, scissors between the hats, a stapler for the rim. */
  readonly slap: readonly Beat[];
  readonly snip: readonly Beat[];
  readonly staple: readonly Beat[];
}

/** One piece of music. Everything is written in C minor and moved to the key of the round. */
export interface Theme {
  readonly chords: readonly Chord[];
  /** The loop off the old record: a dark piano, two hands. */
  readonly keys: readonly Bar[];
  readonly bass: readonly Bar[];
  /** The tune, two strings of the guitar at a time. The second time round it goes somewhere else. */
  readonly hook: readonly (readonly Bar[])[];
  /** What the other one says when the tune takes a breath. */
  readonly answer: readonly (readonly Bar[])[];
  readonly horns: readonly Bar[];
  readonly wah: readonly Beat[];
  readonly kit: Kit;
}

const KIT: Kit = {
  kick: beats("9......7..8.....", "9......7..8..5..", "9......7..8.....", "9......7..8.5..."),
  snare: beats("....9.......9...", "....9.......9...", "....9.......9...", "....9.......9..6"),
  ghost: beats(".........3......", ".........3.....4", ".........3......", ".......3.3....5."),
  hat: beats("8.6.8.6.8.6.8.65", "8.6.8.6.8.658.6.", "8.6.8.6.8.6.8.65", "8.6.8.658.6.8..."),
  open: beats("................", "................", "................", "..............7."),
  shaker: beats("6353635363536353", "6353635363536353", "6353635363536353", "6353635363536353"),
  conga: beats("...4......5..3..", "...4..5.......43", "...4......5..3..", "...4..5...4.5.64"),
  clap: beats("....8.......8...", "....8.......8...", "....8.......8...", "....8.......8..."),
  scratch: beats("................", "..........5..7..", "................", "..........6.8..."),
  slap: beats("....7.......8...", "....7.......8...", "....7.......8...", "....7.......8..5"),
  snip: beats("..........6...4.", "......5.......4.", "..........6...4.", "......5........."),
  staple: beats("................", "...........4....", "................", ".......5........"),
};

/** The big one: three steps down, a breath, three steps up, and the last time it bends away. */
export const STAIRS: Theme = {
  chords: [
    { root: 36, notes: [55, 60, 63], colours: [0, 3, 7, 10] },
    { root: 31, notes: [55, 58, 62], colours: [2, 5, 7, 10] },
    { root: 32, notes: [56, 60, 63], colours: [0, 3, 7, 8] },
    { root: 31, notes: [55, 59, 62], colours: [2, 5, 7, 11] },
  ],
  keys: tune(
    `C3+G3+Eb4:5! .:1 G3+C4+Eb4:2 .:2 G3+C4+Eb4:3 .:3 | G2+D3+Bb3:5! .:1 G3+Bb3+D4:2 .:2 G3+Bb3+D4:3 .:1 C4:1? D4:1? |
     Ab2+Eb3+C4:5! .:1 Ab3+C4+Eb4:2 .:2 Ab3+C4+Eb4:3 .:3 | G2+D3+B3:5! .:1 G3+B3+D4:2 .:2 G3+B3+D4:2 F3+B3+D4:4`,
  ),
  bass: tune(
    `C2:6! .:1 C2:2 .:1 Eb2:3 C2:3 | G1:6! .:1 G1:2 .:1 Bb1:3 G1:3 |
     Ab1:6! .:1 Ab1:2 .:1 C2:3 Ab1:3 | G1:6! .:1 G1:2 .:1 B1:3 D2:3`,
  ),
  hook: [
    tune("G4+Eb5:3! F4+D5:3 Eb4+C5:2 .:2 G4:2 Bb4:2 C5:2 | Bb4+D5:8! .:8 | G4+Eb5:3! F4+D5:3 Eb4+C5:2 .:2 Ab4:2 Bb4:2 C5:2 | G4+Eb5:3 F4+D5:3 D4+B4:6! .:4"),
    tune("G4+Eb5:3! F4+D5:3 Eb4+C5:2 .:2 G4:2 Bb4:2 C5:2 | Bb4+D5:4! D5+F5:3 C5+Eb5:3 Bb4+D5:2 .:4 | Eb5+G5:3! D5+F5:3 C5+Eb5:2 .:2 C5:2 D5:2 Eb5:2 | B4+D5:3 C5+Eb5:1 B4+D5:2 G4+B4:4! .:6"),
  ],
  answer: [
    tune(".:16 | .:8 Bb3+D4+G4:2 .:1 G4:1 F4:1 G4:1 Bb4:2 | .:16 | .:12 B3+D4+G4:4"),
    tune(".:16 | .:12 G4:1 F4:1 D4:2 | .:16 | .:10 G4:2 F4:2 D4:2"),
  ],
  horns: tune(".:16 | .:16 | .:16 | .:8 G4+B4+D5:1 .:1 G4+B4+F5:2! .:4"),
  wah: beats("..5...4...3..5..", "..5...4...3..54.", "..5...4...3..5..", "..5...4..54..5.4"),
  kit: KIT,
};

/** The street one: a low guitar line that walks round the block, with the piano answering above it. */
export const BLOCK: Theme = {
  chords: [
    { root: 36, notes: [55, 60, 63], colours: [0, 3, 5, 7, 10] },
    { root: 36, notes: [55, 60, 63], colours: [0, 3, 5, 7, 10] },
    { root: 41, notes: [56, 60, 65], colours: [0, 3, 5, 8] },
    { root: 31, notes: [55, 59, 65], colours: [2, 5, 7, 11] },
  ],
  keys: tune(
    `C3+G3:4! .:2 G3+C4+Eb4:2 .:4 G3+C4+Eb4:2 .:2 | C3+G3:4! .:2 G3+C4+Eb4:2 .:2 Ab3+C4+F4:2 G3+C4+Eb4:2 .:2 |
     F2+C3:4! .:2 Ab3+C4+F4:2 .:4 Ab3+C4+F4:2 .:2 | G2+D3:4! .:2 G3+B3+F4:2 .:2 G3+B3+F4:2 .:1 G3+B3+D4:3`,
  ),
  bass: tune(
    `C2:3! .:1 C2:2 .:2 Eb2:2 F2:2 .:2 Bb1:2 | C2:3! .:1 C2:2 .:4 G1:2 Bb1:2 B1:2 |
     F2:3! .:1 F2:2 .:2 Ab2:2 F2:2 .:2 Eb2:2 | G1:3! .:1 G1:2 .:4 B1:2 D2:2 B1:2`,
  ),
  hook: [
    tune("C4:3! C4:1 Eb4:2 C4:2 F4:2 Gb4:2~ F4:2 Eb4:2 | C4:3 Bb3:1 G3+C4:4! .:8 | C4:3! C4:1 Eb4:2 C4:2 Ab4:2 G4:2~ F4:2 Eb4:2 | D4:3 C4:1 G3+B3:4! .:8"),
    tune("C4:3! C4:1 Eb4:2 C4:2 F4:2 Gb4:2~ F4:2 Eb4:2 | C4:2 Eb4:2 C4+G4:4! .:8 | C5:3! C5:1 Bb4:2 Ab4:2 G4:2~ F4:2 Eb4:2 F4:2 | G4:3 F4:1 D4+G4:4! .:8"),
  ],
  answer: [
    tune(".:16 | .:8 Eb4+G4+C5:2 .:1 Eb4+G4+C5:1 F4+Ab4+C5:2 Eb4+G4+C5:2 | .:16 | .:8 F4+B4+D5:2 .:1 F4+B4+D5:1 D4+G4+B4:4"),
    tune(".:16 | .:8 C5+Eb5:2 .:1 Bb4+D5:1 G4+C5:4 | .:16 | .:8 B4+D5:2 .:1 B4+D5:1 G4+B4:4"),
  ],
  horns: tune("G4+C5+Eb5:1! .:15 | .:14 G4+C5+Eb5:1 .:1 | Ab4+C5+F5:1! .:15 | .:8 G4+B4+F5:1 .:2 G4+B4+F5:1 .:4"),
  wah: beats("..5..4....3..5..", "..5..4....3..5.4", "..5..4....3..5..", "..5..4...54..5.."),
  kit: {
    ...KIT,
    kick: beats("9...6...8.8.....", "9...6...8.8..5..", "9...6...8.8.....", "9...6...8.8.5..."),
    snare: beats("....9.......9...", "....9.......9..5", "....9.......9...", "....9.......9.6."),
    ghost: beats(".......3.......4", ".........3......", ".......3.......4", ".......3.....4.."),
  },
};

export const THEMES = { stairs: STAIRS, block: BLOCK } as const;
export type ThemeName = keyof typeof THEMES;
