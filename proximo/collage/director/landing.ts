import type { Vector3 } from "three";
import type { Zone } from "@/lib/shared/types";
import type { CrowdMood, Cue, GuessView, PickView } from "../contract";
import { lonelyShot } from "./lonely";
import { ACCENTS, landingShot, LONELY_HOLD, mixShot, scaleShot } from "./shots";
import { roughSpot, type Show } from "./show";
import type { Take } from "./take";
import { IMPACT, LAST_TENTH, LOUDNESS, NOT_BEST, TIMING } from "./timing";

const HALL: Record<Zone, { mood: CrowdMood; power: number; cue: Cue | null; land: Cue }> = {
  target: { mood: "jump", power: 1, cue: "crowd.cheer", land: "land.close" },
  rim: { mood: "jump", power: 0.9, cue: "crowd.cheer", land: "land.close" },
  paint: { mood: "lean", power: 1, cue: "crowd.ooh", land: "land.close" },
  midrange: { mood: "lean", power: 0.5, cue: "crowd.murmur", land: "land.mid" },
  three: { mood: "murmur", power: 0.7, cue: null, land: "land.mid" },
  deep: { mood: "murmur", power: 0.35, cue: null, land: "land.far" },
  far: { mood: "quiet", power: 1, cue: null, land: "land.far" },
};
/** The hall goes silent and a ball bounces away, somewhere far off. Seconds after the slap. */
const LONELY_BALL = [0.4, 0.68, 0.88, 1.01, 1.09] as const;

export interface Landings {
  /** Something moves in this very frame, long before the rank is known. */
  throwPick(pick: PickView): void;
  land(guess: GuessView, take: Take): Promise<void>;
  putBack(pick: PickView, take: Take): Promise<void>;
  /** The round is over. Whoever is still waiting for a rank goes back, except the one that is about to be thrown at the mystery player. */
  letGo(except: string | null): void;
  readonly inHand: number;
  readonly inTheAir: number;
  /** Settles when nobody is in the air. */
  landed(): Promise<void>;
  update(): void;
}

export function createLandings(show: Show): Landings {
  const { stage, cast, world, court, operator, tempo } = show;
  const { clock, rig } = stage;
  const cutAt = new Map<string, { pick: PickView; at: number }>();
  const watchers: (() => void)[] = [];
  let air = 0;
  let turn = 0;
  let slowed = false;
  /** Where the last slap really was, told by the cast a moment before its promise settles. */
  const slaps = new Map<string, Vector3>();
  show.hear(({ moment, at, id }) => { if (moment === "slap" && id) slaps.set(id, at.clone()); });

  /** The camera breathes in while the scissors run, so the push that follows has something to push from. */
  const windUp = (): void => operator.aim(() => scaleShot(show.playing(), 1.025), 4);

  /** Turns the camera to where this guess is going to land. Returns how long it should stay there. */
  const follow = (guess: GuessView): number => {
    const { zone, best } = guess;
    const { push, yaw, pitch, lens, hold } = ACCENTS[zone];
    const feet = (): Vector3 => court.spots.get(guess.id) ?? roughSpot(guess);
    const share = push * (best ? 1 : 0.35);
    if (stage.calm || (share < 0.1 && !lonely(guess))) { show.home(5); return hold; }
    if (lonely(guess)) {
      court.teased = true;
      operator.aim(() => lonelyShot(rig.frame, feet()), 6);
      return LONELY_HOLD;
    }
    operator.aim(() => mixShot(show.playing(), landingShot(rig.frame, feet(), { yaw: yaw * Math.max(-1, Math.min(1, feet().x / 1.5)), pitch, lens }), share), 6.5);
    return best ? hold : hold * 0.6;
  };
  /** Funny once a round, and only when nothing else is going on. */
  const lonely = ({ zone, best }: GuessView): boolean => zone === "far" && best && !court.teased && air === 1 && !tempo.rushing && !rig.frame.keyboard;

  const answer = (guess: GuessView): void => {
    const { zone, best } = guess;
    const scale = best ? 1 : NOT_BEST;
    const { freeze, kick, shake } = IMPACT[zone];
    const hall = HALL[zone];
    const feet = slaps.get(guess.id);
    if (feet) { court.spots.set(guess.id, feet); slaps.delete(guess.id); }
    if (best) court.best = zone;
    show.log.mark("slap");
    tempo.clear();
    if (best && air === 1) tempo.freeze(freeze);
    if (kick) rig.kick(kick * scale);
    if (shake) rig.shake(shake * scale);
    show.cue(hall.land, { power: LOUDNESS[zone] * scale, pan: pan(feet) });
    if (hall.cue) show.cue(hall.cue, { power: hall.power * scale });
    world.crowd(!best && hall.mood === "jump" ? "lean" : hall.mood, hall.power * scale);
    if (best) { world.reach(zone); show.cue("best", { power: 0.35 + LOUDNESS[zone] * 0.65 }); }
    operator.refresh();
  };

  return {
    get inHand() { return cutAt.size; },
    get inTheAir() { return air; },
    landed: () => (air === 0 ? Promise.resolve() : new Promise((resolve) => { watchers.push(resolve); })),
    throwPick(pick) {
      cutAt.set(pick.id, { pick, at: clock.now });
      cast.cut(pick);
      show.log.mark("cut");
      if (air === 0) windUp();
    },
    async land(guess, take) {
      air += 1;
      let flying = true;
      const down = (): void => {
        if (flying) air -= 1;
        flying = false;
        if (air === 0) for (const tell of watchers.splice(0)) tell();
      };
      const mine = ++turn;
      try {
        const early = TIMING.cut - (clock.now - (cutAt.get(guess.id)?.at ?? -1));
        if (early > 0) await show.wait(early);
        cutAt.delete(guess.id);
        const beats = cast.land(guess);
        /* The camera has to know where it will be before it gets there, or the newest guess lands outside the picture. */
        court.spots.set(guess.id, cast.flight?.to.clone() ?? roughSpot(guess));
        if (mine === turn) court.newest = guess.id;
        const joke = lonely(guess);
        const hold = mine === turn ? follow(guess) : 0;
        await show.within(beats.shown, TIMING.flight[guess.zone] + 0.5);
        take.show();
        answer(guess);
        if (joke) LONELY_BALL.forEach((delay, i) => show.cue("ball.bounce", { delay, power: 0.34 - i * 0.055, pan: 0.5 }));
        down();
        await Promise.all([show.within(beats.done, TIMING.settle + 1), show.wait(hold)]);
        if (guess.zone === "far" && mine === turn) world.crowd("murmur", 0.4);
      } finally {
        down();
      }
      /* A newer guess, a page or the solve may have taken the camera in the meantime. */
      if (mine === turn && court.open) show.home(3.6);
    },
    async putBack(pick, take) {
      cutAt.delete(pick.id);
      take.show();
      if (air === 0 && court.open) show.home(5);
      await show.within(cast.putBack(pick).done, TIMING.putBack + 0.6);
    },
    letGo(except) {
      turn += 1;
      for (const [id, { pick }] of [...cutAt]) if (id !== except) cast.putBack(pick);
      cutAt.clear();
    },
    update() {
      const { flight } = cast;
      if (!flight) { slowed = false; return; }
      const close = flight.zone === "rim" || flight.zone === "target";
      if (slowed || !close || air > 1 || cutAt.size > 0 || flight.share < LAST_TENTH.from) return;
      slowed = true;
      tempo.slow(LAST_TENTH.rate, 0.6, 0.05);
    },
  };
}

const pan = (feet: Vector3 | undefined): number => Math.max(-0.7, Math.min(0.7, (feet?.x ?? 0) / 5));
