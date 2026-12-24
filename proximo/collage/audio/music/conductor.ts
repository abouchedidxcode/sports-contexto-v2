import type { MusicState } from "../../contract";
import type { Dice } from "../engine/chance";
import type { Desk } from "../engine/desk";
import type { Voices } from "../engine/voices";
import type { Band, Drum } from "./band";
import type { Dust } from "./dust";
import { COVER, FINALE, roundMusic, type RoundMusic } from "./rounds";
import { fold, playPulse, playStep, PULSE_TEMPO, sixteenth, timeOf } from "./score";
import { SECTIONS, type Block, type SectionName } from "./sections";
import { THEMES, type Chord } from "./themes";
import { STEPS } from "./notation";

/** Which notes fit this very moment. Rewards are played with them, so they always belong to the tune. */
export interface Harmony { key: number; chord: Chord; tempo: number }

export interface Conductor {
  go(state: MusicState, round?: number): void;
  tension(level: number): void;
  tick(): void;
  /** The points went in: the whole band comes back on this very moment. */
  land(at: number): void;
  /** A page came down on the table. If a new tune is waiting, it starts with that. */
  pageDown(at: number): void;
  /** The shot clock said a whole second. */
  second(at: number): void;
  harmony(at: number): Harmony;
  readonly state: MusicState;
  readonly round: number;
}

interface Song {
  round: RoundMusic;
  section: SectionName;
  /** Takes over at the next four bars. */
  next: SectionName | null;
  origin: number;
  step: number;
  order: Block[];
  pulse: boolean;
}

/** Seconds of music that are always planned ahead, so a busy frame is never heard. */
const AHEAD = 0.36;
/** From the start of a page to its landing, when nobody tells. */
const PAGE = 1.02;
/** How loud the needle is while the band plays, and while it holds its breath. */
const DUST = { under: -47, alone: -40 } as const;
const PLAYED: Partial<Record<MusicState, SectionName>> = { cover: "cover", think: "think", close: "close", between: "between", finale: "finale" };

export function createConductor(context: BaseAudioContext, desk: Desk, voices: Voices, band: Band, dust: Dust, roll: Dice): Conductor {
  let state: MusicState = "off";
  let number = 0;
  let song: Song | null = null;
  let waiting: { song: Song; at: number } | null = null;
  let strain = 0;
  let opened = false;

  const now = (): number => context.currentTime;
  const colour = (name: SectionName, at: number, glide: number): void => {
    const { level, tone } = SECTIONS[name];
    const calm = name === "think" ? strain : 0;
    desk.level("music", level + calm * 1.5, at, glide);
    desk.tone(tone * (1 + calm * 0.7), at, glide);
  };
  /** The blocks of a section in their own order the first time, shuffled after that, never the same one twice in a row. */
  const blockAt = (one: Song, turn: number): Block => {
    const { blocks } = SECTIONS[one.section];
    while (one.order.length <= turn) {
      const fresh: Block[] = [...blocks];
      if (one.order.length > 0) for (let i = fresh.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j] as Block, fresh[i] as Block]; }
      if (fresh.length > 1 && fresh[0] === one.order[one.order.length - 1]) fresh.push(fresh.shift() as Block);
      one.order.push(...fresh);
    }
    return one.order[turn] as Block;
  };
  const begin = (round: RoundMusic, section: SectionName, at: number, next: SectionName | null = null): Song => ({ round, section, next, origin: at, step: 0, order: [], pulse: false });
  const start = (fresh: Song, at: number): void => {
    voices.clear(at - 0.004, 0.05);
    fresh.origin = at;
    fresh.step = 0;
    song = fresh;
    waiting = null;
    colour(fresh.section, at, 0.02);
    if (fresh.section === "full" || fresh.section === "finale") band.hit("crash", at, 0.8);
  };
  /** A quick hand on the record and a few drums that lead into the first beat. */
  const leadIn = (at: number, tempo: number): void => {
    const step = sixteenth(tempo);
    const [from, room] = [now(), at - now()];
    band.hit("scratch", from + 0.02, 0.8, room > 0.5 ? 0 : 4);
    const pickup: readonly (readonly [Drum, number, number])[] = [["kick", 8, 0.62], ["hat", 7, 0.7], ["snare", 6, 0.6], ["ghost", 5, 0.7], ["kick", 4, 0.66], ["ghost", 3, 0.8], ["snare", 2, 0.7], ["ghost", 1, 0.95]];
    for (const [what, before, force] of pickup) if (room > step * (before + 1)) band.hit(what, at - step * before, force);
  };
  /** Stops what plays and lets the new tune come in when the page lands. */
  const arrive = (fresh: Song, at: number): void => {
    voices.clear(now(), 0.12);
    song = null;
    colour("full", now(), 0.03);
    leadIn(at, fresh.round.tempo);
    waiting = { song: fresh, at };
  };
  /** Another arrangement of what is playing, from the next beat on. */
  const change = (section: SectionName): void => {
    if (!song || song.pulse) return;
    if (song.section === "full" || song.section === "finale") { song.next = section; return; }
    const beat = Math.ceil((now() + 0.05 - song.origin) / (sixteenth(song.round.tempo) * 4)) * 4;
    const at = timeOf(song.origin, song.round.tempo, beat);
    voices.clear(at - 0.012, 0.03);
    song.section = section;
    song.step = Math.min(song.step, beat);
    song.order = song.order.slice(0, Math.floor(beat / STEPS / 4));
    song.next = null;
    colour(section, at, 0.12);
  };
  const pulseFrom = (at: number): void => {
    voices.clear(at - 0.004, 0.05);
    const round = song?.round ?? roundMusic(number);
    song = { ...begin(round, "close", at), pulse: true };
    waiting = null;
    colour("close", at, 0.05);
  };

  const plan = (): void => {
    const horizon = now() + AHEAD;
    if (waiting && waiting.at < horizon) { const { song: fresh, at } = waiting; start(fresh, at); }
    if (!song) return;
    const tempo = song.pulse ? PULSE_TEMPO : song.round.tempo;
    while (timeOf(song.origin, tempo, song.step) < now() - 0.03) song.step += 1;
    for (let at = timeOf(song.origin, tempo, song.step); at < horizon; at = timeOf(song.origin, tempo, song.step)) {
      if (song.pulse) playPulse(band, song.round.key, song.step, song.origin + song.step * sixteenth(PULSE_TEMPO));
      else {
        const turn = Math.floor(song.step / STEPS / 4);
        /* A page opens with the whole tune. Halfway through, the band already starts to walk to the back of the room. */
        if (song.next && song.section === "full" && song.step === STEPS * 2) colour(song.next, at, 5);
        if (song.next && song.step > 0 && song.step % (STEPS * 4) === 0) { song.section = song.next; song.next = null; song.order = song.order.slice(0, turn); colour(song.section, at, 0.2); }
        playStep(band, { round: song.round, section: song.section, block: blockAt(song, turn), step: song.step, at });
      }
      song.step += 1;
    }
  };

  return {
    get state() { return state; },
    get round() { return number; },
    go(next, round) {
      if (next === state && (round === undefined || round === number)) return;
      const before = state;
      state = next;
      const fresh = !opened;
      if (next !== "off") opened = true;
      if (next === "cover") number = 0;
      const playing = next === "think" || next === "close" || next === "hot";
      const newPage = playing && (round !== undefined ? round !== number : before === "between" || before === "cover" || before === "off");
      if (round !== undefined) number = round; else if (newPage) number += 1;

      if (next === "off") dust.lift(now()); else dust.run(next === "reveal" ? DUST.alone : DUST.under, now());

      if (next === "off") { voices.clear(now(), 0.35); song = null; waiting = null; }
      else if (next === "reveal") { voices.clear(now(), 0.1); song = null; waiting = null; band.hit("scratch", now() + 0.02, 0.45, 3); }
      else if (next === "cover") arrive(begin(COVER, "full", 0, "cover"), now() + (fresh ? 0.42 : 0.9));
      else if (next === "finale") arrive(begin(FINALE, "finale", 0), now() + 1.4);
      else if (newPage) arrive(begin(roundMusic(number), "full", 0, PLAYED[next] ?? "close"), now() + PAGE);
      else if (next === "hot") pulseFrom(now() + 0.02);
      else {
        const section = PLAYED[next] ?? "think";
        if (waiting) waiting.song.next = section;
        else if (!song || song.pulse) start(begin(song?.round ?? roundMusic(number), section, 0), now() + 0.06);
        else change(section);
      }
      plan();
    },
    tension(level) {
      strain = Math.max(0, Math.min(1, level));
      if (song && !song.pulse && song.section === "think") colour("think", now(), 1.2);
    },
    tick: plan,
    land(at) {
      if (state !== "reveal") return;
      start(begin(roundMusic(number), "full", at, "between"), at);
      band.hit("hey", at + 0.01, 0.9);
      plan();
    },
    pageDown(at) {
      if (!waiting || at < waiting.at - 0.45 || at > waiting.at + 0.2) return;
      const { song: fresh } = waiting;
      start(fresh, at);
      plan();
    },
    second(at) {
      if (!song?.pulse) return;
      const half = sixteenth(PULSE_TEMPO) * 4;
      const off = (at - song.origin) % half;
      const miss = off > half / 2 ? off - half : off;
      if (Math.abs(miss) < 0.018) return;
      /* The clock is right. Whatever was planned moves over to it. */
      const beat = Math.round((at - song.origin) / half) * 4;
      voices.clear(at + 0.02, 0.02);
      song.origin = at - beat * sixteenth(PULSE_TEMPO);
      song.step = beat + 1;
      plan();
    },
    harmony(at) {
      const round = song?.round ?? waiting?.song.round ?? (number > 0 ? roundMusic(number) : COVER);
      const bar = song && !song.pulse ? Math.max(0, Math.floor((at - song.origin) / (sixteenth(round.tempo) * STEPS))) : 0;
      const { chords } = THEMES[round.theme];
      return { key: fold(round.key, -5, 6), chord: chords[bar % chords.length] as Chord, tempo: round.tempo };
    },
  };
}
