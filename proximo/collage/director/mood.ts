import type { StageClock } from "../contract";
import { clamp01 } from "../engine/ease";
import { damp } from "../engine/spring";
import type { Show } from "./show";
import { NEARNESS } from "./timing";

/** Under this many seconds the hall claps along with the shot clock. */
const COUNTDOWN = 5;
const TOLD = 0.015;

export interface Mood { update(clock: StageClock, waitingForARank: boolean): void }

/** Everything that has no beginning and no end: the mystery player listening, the heat of the shot clock, the hall clapping the last seconds down. */
export function createMood(show: Show): Mood {
  const { stage, cast, world, court } = show;
  const now = { alert: 0, heat: 0, tension: 0 };
  const told = { alert: -1, heat: -1, tension: -1 };
  let beat = -1;

  const tell = (name: keyof typeof now, act: (level: number) => void): void => {
    if (Math.abs(now[name] - told[name]) < TOLD) return;
    told[name] = now[name];
    act(now[name]);
  };
  const countDown = (): void => {
    const { secondsLeft, paused } = stage.mood;
    if (secondsLeft === null || paused || secondsLeft > COUNTDOWN || secondsLeft <= 0) { beat = -1; return; }
    const next = Math.floor(secondsLeft * 2);
    if (next === beat) return;
    beat = next;
    const urgency = 1 - secondsLeft / COUNTDOWN;
    show.cue("crowd.clap", { power: 0.35 + urgency * 0.5 });
    if (next % 2 === 1) show.cue("clock.tick", { power: 0.5 + urgency * 0.5 });
  };

  return {
    update(clock, waitingForARank) {
      const { typing, heat, paused } = stage.mood;
      const near = court.best ? NEARNESS[court.best] : 0;
      const pressure = court.open && !paused ? heat : 0;
      const listening = typing > 0 ? Math.min(1, 0.5 + typing * 0.06) : 0;
      const wanted = court.open ? Math.max(listening, waitingForARank ? 0.85 : 0, near * 0.35, pressure * 0.45) : 0;
      now.alert = damp(now.alert, wanted, wanted > now.alert ? 9 : 2.5, clock.real);
      now.heat = damp(now.heat, pressure, 2.2, clock.real);
      now.tension = damp(now.tension, clamp01(near * 0.55 + pressure * 0.55), 1.6, clock.real);
      tell("alert", (level) => cast.alert(level));
      tell("heat", (level) => world.heat(level));
      tell("tension", (level) => stage.sound.tension(level));
      countDown();
    },
  };
}
