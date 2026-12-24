"use client";
/**
 * Arcade sound effects, synthesised with WebAudio (no audio files). OFF by default; the player opts in. The AudioContext
 * is created only after a user gesture, so browsers never block or warn.
 */
import { store } from "./storage";

const KEY = "proximo:v3:sound";
type Wave = OscillatorType;
let ctx: AudioContext | null = null;
let enabled = false;

export const soundOn = (): boolean => enabled;
export function loadSound(): boolean { enabled = store.get<boolean>(KEY, false) === true; return enabled; }
export function setSound(on: boolean): void { enabled = on; store.set(KEY, on); if (on) blip(660, 0.08, "square"); }

function audio(): AudioContext | null {
  if (!enabled || typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function blip(freq: number, seconds: number, wave: Wave, delay = 0, volume = 0.05, slideTo?: number): void {
  const c = audio();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

const arpeggio = (notes: number[], step: number, wave: Wave = "square"): void => notes.forEach((n, i) => blip(n, step * 1.4, wave, i * step));

export const sfx = {
  click: (): void => blip(520, 0.05, "square"),
  /** Higher pitch for a closer guess. rank 1 is handled by solve(). */
  guess: (rank: number): void => { const t = Math.max(0, Math.min(1, 1 - Math.log10(Math.max(2, rank)) / 3.2)); blip(220 + t * 520, 0.09, "square", 0, 0.05, 200 + t * 700); },
  hot: (): void => arpeggio([523, 659, 784], 0.06),
  hint: (): void => blip(392, 0.12, "triangle", 0, 0.06, 523),
  solve: (): void => arpeggio([523, 659, 784, 1047, 1319], 0.07),
  clear: (): void => arpeggio([392, 523, 659, 784, 1047, 784, 1047], 0.08),
  pass: (): void => blip(300, 0.25, "sawtooth", 0, 0.04, 120),
  /** Shot clock: a dry tick each of the last five seconds, and a short horn when it runs out (D45). */
  tick: (): void => blip(1200, 0.03, "square", 0, 0.03),
  horn: (): void => { blip(180, 0.45, "sawtooth", 0, 0.05); blip(184, 0.45, "square", 0, 0.03); },
  round: (): void => arpeggio([330, 330, 440], 0.1, "square"),
  final: (): void => arpeggio([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.09),
};
