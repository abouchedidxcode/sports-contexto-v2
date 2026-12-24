import { Quaternion, Vector3 } from "three";
import type { Zone } from "@/lib/shared/types";
import type { Beats, MoveName, StageContext, World } from "../contract";
import { STEP_SECONDS } from "../engine/clock";
import { clamp01, mix } from "../engine/ease";
import { randomOf } from "../engine/random";
import { LOUDNESS, NOT_BEST, TIMING } from "../director/timing";
import { perform, signal } from "./act";
import { sailTo, SAILS, skyFor, type Route } from "./flight";
import type { Guest } from "./guest";
import type { Teller } from "./moments";
import { AIRBORNE, stillOf } from "./repertoire";
import { TUNING } from "./tuning";

/** The body in the frame of contact: knees deep, arms out. Taken from the landing of a jump. */
const CROUCH: readonly [MoveName, number] = ["block", 15];
/** Far away nobody lands well. */
const CLUMSY: readonly [MoveName, number] = ["knees", 0];

interface Contact {
  /** How far the card leans back when it hits, radians. */
  lean: number;
  /** Held poses of the contact frame. */
  hold: number;
  dust: number;
  dots: number;
  /** Overshoot forwards when it springs up. */
  spring: number;
}
const CONTACT: Record<Zone, Contact> = {
  target: { lean: 0.5, hold: 2, dust: 22, dots: 22, spring: 0.24 },
  rim: { lean: 0.62, hold: 2, dust: 22, dots: 26, spring: 0.26 },
  paint: { lean: 0.55, hold: 1, dust: 15, dots: 14, spring: 0.2 },
  midrange: { lean: 0.5, hold: 1, dust: 10, dots: 6, spring: 0.16 },
  three: { lean: 0.45, hold: 1, dust: 7, dots: 0, spring: 0.12 },
  deep: { lean: 0.42, hold: 1, dust: 4, dots: 0, spring: 0.1 },
  far: { lean: 0.78, hold: 2, dust: 2, dots: 0, spring: 0.05 },
};

export interface Flying { from: Vector3; to: Vector3; share: number; zone: Zone }

export interface LandingHands {
  stage: StageContext;
  world: World;
  teller: Teller;
  /** The floor shook here: whoever stands close by feels it, and those whose time is up fall over. */
  shock(guest: Guest, power: number): void;
  /** Tells the camera where to look. Null when it is down. */
  flying(guest: Guest, flight: Flying | null): void;
}

/** Throws a cut-out from where it is to its seat, and lets it land with all its weight. */
export function landOn(hands: LandingHands, guest: Guest): Beats & { finish(): void } {
  const { stage, world, teller } = hands;
  const { actor, guess, seat } = guest;
  const { zone } = guess;
  const [down, slapped] = [CONTACT[zone], signal()];
  const loud = LOUDNESS[zone] * (guess.best ? 1 : NOT_BEST);
  const to = new Vector3(seat.x, world.floorAt(seat.x, seat.z), seat.z);
  guest.floor = to.y;
  guest.busy = true;
  const [from, half, size] = [actor.object.position.clone(), guest.person.tall / 2, actor.object.scale.x];
  const route: Route = {
    from, fromTurn: actor.object.quaternion.clone() as Quaternion, to, half, sail: { ...SAILS[zone], bow: skyFor(stage.rig, from, to, half, SAILS[zone].bow) },
    lean: down.lean, roll: randomOf(guest.id, 5) * 2 - 1,
  };
  const flight: Flying = { from: route.from, to, share: 0, zone };

  const play = perform(stage, "land", async (act) => {
    act.finally(() => { hands.flying(guest, null); slapped.give(); guest.busy = false; if (!actor.gone) { guest.settle("crowd"); if (!guest.tag) guest.pin(guess.best); } });
    hands.flying(guest, flight);
    teller.tell("throw", route.from, 0.6 + loud * 0.4, guest.id);
    const airborne = actor.learn(AIRBORNE[zone], { seed: randomOf(guest.id, 6) });
    if (!stage.calm) {
      actor.mark();
      const still = stillOf(airborne);
      let drawn = -1;
      await act.run(TIMING.flight[zone], (share) => {
        flight.share = share;
        sailTo(actor.object, route, share);
        actor.object.scale.setScalar(mix(size, 1, clamp01(share * 3)));
        actor.card.rotation.x = 0;
        /* A new drawing for every twelfth of a second in the air: letting go, reaching out, bracing for the floor. */
        const pose = Math.floor((share * TIMING.flight[zone]) / STEP_SECONDS + 0.01);
        if (pose === drawn || share >= 1) return;
        drawn = pose;
        actor.toward(airborne, still + Math.max(0, pose - 2), Math.min(1, 0.5 + pose * 0.5));
      }, { stepped: false });
    }

    /* Contact. The clock holds this very frame, everything that answers the slap answers now. */
    stage.clock.strike();
    const crouch = actor.learn(...pick(zone === "far" ? CLUMSY : CROUCH));
    actor.strike(crouch, (zone === "far" ? CLUMSY : CROUCH)[1]);
    actor.object.position.copy(to);
    actor.object.scale.setScalar(1);
    actor.object.rotation.set(0, guest.turned, 0);
    actor.card.rotation.set(-down.lean, 0, 0);
    actor.stand();
    actor.bend(-0.3 - loud * 0.35, 0.12 * route.roll);
    hands.flying(guest, null);
    world.stomp(to, 0.25 + loud * 0.75);
    if (down.dust) stage.paper.burst("dust", to, { count: down.dust, power: 0.35 + loud * 0.65, up: 0.25, spread: 1 });
    if (down.dots) stage.paper.burst("dots", to, { count: down.dots, power: 0.5 + loud * 0.6, up: 0.7, spread: 1, tints: [stage.palette.spot1, stage.palette.spot2, stage.palette.ink] });
    teller.play(loud > 0.6 ? "paper.slapBig" : "paper.slap", to, 0.45 + loud * 0.55);
    teller.tell("slap", to, loud, guest.id);
    slapped.give();
    hands.shock(guest, loud);
    if (stage.calm) return;
    await act.hold(down.hold);

    /* Up again: one drawing half way, one that goes too far, then the pose it keeps. The tag is slapped on as it comes up. */
    const role = guest.role ?? guest.learn("stand");
    actor.mark();
    actor.toward(role, guest.still, 0.5);
    actor.card.rotation.x = -TUNING.lean - (down.lean - TUNING.lean) * 0.35;
    actor.stand();
    actor.bend(0, 0);
    await act.hold(1);
    actor.strike(role, guest.still);
    actor.card.rotation.x = -TUNING.lean + down.spring;
    actor.stand();
    actor.spring(1.1 + loud * 1.6);
    actor.jolt(route.roll * (1.6 + loud * 2.4), 1.2 + loud * 1.8);
    await act.hold(1);
    actor.card.rotation.x = -TUNING.lean + down.spring * -0.3;
    const tag = guest.pin(guess.best);
    tag.knock(5.5);
    teller.tell("tag", to, 0.7 + loud * 0.3, guest.id);
    await act.hold(1);
    actor.card.rotation.x = -TUNING.lean;
    const spent = (down.hold + 3) * STEP_SECONDS;
    if (TIMING.settle > spent) await act.wait(TIMING.settle - spent);
    teller.tell("settle", to, loud, guest.id);
  });
  return { shown: slapped.heard, done: play.done, finish: () => play.finish() };
}

const pick = ([name]: readonly [MoveName, number]): [MoveName] => [name];
