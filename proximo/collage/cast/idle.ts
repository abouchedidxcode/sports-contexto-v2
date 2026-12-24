import type { Quality, StageClock } from "../contract";
import type { Guest } from "./guest";

interface Bit { guest: Guest; steps: readonly number[]; at: number }
/** How many people do something at the same moment. Everybody else holds their pose, as in a real stop-motion set. */
const ACTIVE: Record<Quality, number> = { low: 1, mid: 1, high: 2 };
/** Seconds between two bits of the same person. */
const PAUSE = { least: 2.6, most: 7 } as const;

/**
 * The life of a court on which nothing happens. One or two people at a time do a little of what they are doing: a few bounces of the ball, a
 * weight shift, a hand that comes up. Then they hold still again.
 */
export class IdleLife {
  readonly #playing: Bit[] = [];
  readonly #next = new Map<string, number>();
  constructor(private readonly random: () => number) {}

  /** Once for every held pose. */
  step(guests: Iterable<Guest>, clock: StageClock, quality: Quality): void {
    for (let i = this.#playing.length - 1; i >= 0; i--) {
      const bit = this.#playing[i] as Bit;
      const step = bit.steps[bit.at];
      if (bit.guest.busy || bit.guest.actor.gone || step === undefined || !bit.guest.role) { this.#playing.splice(i, 1); continue; }
      bit.guest.actor.strike(bit.guest.role, bit.guest.still + step, "crowd");
      bit.guest.actor.stand();
      bit.at += 1;
    }
    for (const guest of guests) {
      if (guest.busy || !guest.role) continue;
      const due = this.#next.get(guest.id) ?? clock.now + this.#pause() * 0.6;
      this.#next.set(guest.id, due);
      if (clock.now < due || this.#playing.length >= ACTIVE[quality] || this.#playing.some((bit) => bit.guest === guest)) continue;
      this.#next.set(guest.id, clock.now + this.#pause());
      this.#playing.push({ guest, at: 0, steps: this.#bitFor(guest) });
      guest.actor.glance(Math.sign(-guest.seat.x) * (this.random() < 0.5 ? 1 : 0));
      if (this.random() < 0.5) guest.actor.jolt((this.random() - 0.5) * 1.6, 0.4);
    }
  }

  forget(id: string): void { this.#next.delete(id); }
  clear(): void { this.#next.clear(); this.#playing.length = 0; }

  #pause(): number { return PAUSE.least + this.random() * (PAUSE.most - PAUSE.least); }

  #bitFor({ role }: Guest): readonly number[] {
    if (!role) return [];
    if (role.loop) {
      const turns = role.steps <= 12 ? 1 + Math.floor(this.random() * 2) : 1;
      const length = Math.min(role.steps * turns, 24);
      return Array.from({ length: length + 1 }, (_, i) => (i === length ? 0 : i));
    }
    /* Not the whole jump again, only somebody holding a difficult pose. */
    return this.random() < 0.5 ? [0.5, 1, 1, 1, 0.5, 0] : [-0.5, -1, -1, 0.4, 0.4, 0];
  }
}
