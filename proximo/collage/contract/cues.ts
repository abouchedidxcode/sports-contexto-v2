/** Every sound in the game. The stage and the interface ask for cues by name, the audio stream decides what they sound like. */
export const CUES = [
  "ui.tap", "ui.key", "ui.open", "ui.close", "ui.pick", "ui.empty",
  "paper.snip", "paper.whoosh", "paper.slap", "paper.slapBig", "paper.tear", "paper.rip", "paper.flutter", "paper.page", "paper.unfold", "paper.rustle",
  "tape.pull", "tape.stick", "staple", "marker.short", "marker.long", "stamp", "sticker",
  "ball.bounce", "ball.rim", "ball.board", "ball.swish", "ball.slam", "shoe.squeak",
  "crowd.murmur", "crowd.ooh", "crowd.cheer", "crowd.roar", "crowd.aww", "crowd.clap",
  "clock.tick", "clock.horn", "hint.drop", "land.close", "land.mid", "land.far", "best", "foresight",
  "whistle", "camera.click", "confetti", "count.tick", "count.end", "band.reveal",
] as const;
export type Cue = (typeof CUES)[number];

export interface CueOptions {
  /** -1 left to 1 right. */
  pan?: number;
  /** 0 to 1, how hard. */
  power?: number;
  /** Seconds from now. */
  delay?: number;
  /** 0 to 1, picks a variation and pitch. Leave out for a fresh random one. */
  seed?: number;
}

export type MusicState = "off" | "cover" | "think" | "close" | "hot" | "reveal" | "between" | "finale";

export interface Sound {
  /** Call from the first tap or key press. Safe to call often. */
  unlock(): Promise<void>;
  play(cue: Cue, options?: CueOptions): void;
  music(state: MusicState): void;
  /** 0 to 1, follows the shot clock and how close the best guess is. */
  tension(level: number): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  /** The mixed signal, for recordings in tests. */
  tap(): MediaStream | null;
  dispose(): void;
}
