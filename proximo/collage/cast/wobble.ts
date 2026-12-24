/** A spring that swings through its rest a few times before it stops: a head on a paper fastener, a sheet that was just slapped down. */
export class Wobble {
  at = 0;
  speed = 0;
  readonly #pace: number;
  readonly #swing: number;
  readonly #fade: number;

  /** `beats` is swings a second, `damping` 0 for ever to 1 dead stop. */
  constructor(beats: number, damping: number) {
    const pace = beats * Math.PI * 2;
    const loss = Math.min(Math.max(damping, 0.01), 0.98);
    this.#pace = pace;
    this.#fade = loss * pace;
    this.#swing = pace * Math.sqrt(1 - loss * loss);
  }

  /** Solved exactly, so it looks the same at any frame rate and cannot explode. */
  step(seconds: number, rest = 0): number {
    const away = this.at - rest;
    const fade = Math.exp(-this.#fade * seconds);
    const [wave, slope] = [Math.cos(this.#swing * seconds), Math.sin(this.#swing * seconds)];
    const push = (this.speed + this.#fade * away) / this.#swing;
    const speed = fade * (this.speed * wave - ((this.#fade * this.speed + this.#pace * this.#pace * away) / this.#swing) * slope);
    this.at = rest + fade * (away * wave + push * slope);
    this.speed = speed;
    return this.at;
  }

  kick(speed: number): void { this.speed += speed; }
  still(at = 0): void { this.at = at; this.speed = 0; }
  get resting(): boolean { return Math.abs(this.at) < 0.0015 && Math.abs(this.speed) < 0.02; }
}
