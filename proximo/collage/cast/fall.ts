import { MYSTERY_Z, type StageContext } from "../contract";
import { STEP_SECONDS } from "../engine/clock";
import { drop, mix } from "../engine/ease";
import { randomOf } from "../engine/random";
import { perform, type Performance } from "./act";
import type { Guest } from "./guest";
import type { Teller } from "./moments";
import { TUNING } from "./tuning";

/** blast: thrown outward by the hit. quiet: the same, but slowly, because nobody cheers. Both go down on their faces, so only one face is left to look at. page: down before the page lifts. */
export type Manner = "blast" | "quiet" | "page";
const LENGTH: Record<Manner, number> = { blast: 0.25, quiet: 0.62, page: 0.2 };
/** Seconds for the wave to run one unit further out. */
const WAVE = 0.03;
/** Lying cards are a finger's width apart, so two of them never shine through each other. */
const PILE = 0.006;

/** A standing cut-out goes down flat, with one small bounce, and stays there. */
export function topple(stage: StageContext, teller: Teller, guest: Guest, manner: Manner, layer: number): Performance {
  const { actor, seat } = guest;
  const { object, card } = actor;
  const [awayX, awayZ] = [seat.x, seat.z - MYSTERY_Z];
  const far = Math.hypot(awayX, awayZ);
  const thrown = manner === "blast";
  const faceDown = manner !== "page";
  const from = { lean: card.rotation.x, turn: object.rotation.y };
  const to = {
    lean: faceDown ? Math.PI / 2 : -Math.PI / 2,
    turn: faceDown ? Math.atan2(awayX, awayZ) * 0.8 : from.turn + (randomOf(guest.id, 31) - 0.5) * 0.1,
    x: seat.x + (thrown ? (awayX / Math.max(far, 0.5)) * 0.45 : 0), z: seat.z + (thrown ? (awayZ / Math.max(far, 0.5)) * 0.45 : 0),
  };
  const rest = guest.floor + (faceDown ? 0.09 : 0.03) + layer * PILE;
  const lie = (share: number, hop: number): void => {
    card.rotation.x = mix(from.lean, to.lean, share);
    object.rotation.y = mix(from.turn, to.turn, share);
    object.position.set(mix(seat.x, to.x, share), mix(guest.floor, rest, share) + hop, mix(seat.z, to.z, share));
    card.position.y *= 1 - share;
  };
  guest.busy = true;
  return perform(stage, "fall", async (act) => {
    act.finally(() => { if (!actor.gone) { lie(1, 0); actor.bend(0, 0); if (guest.tag) guest.tag.object.visible = !faceDown; } });
    if (stage.calm) return;
    await act.wait(thrown ? far * WAVE : randomOf(guest.id, 32) * (manner === "page" ? 0.05 : 0.4));
    if (thrown) { actor.jolt(3, 4); guest.tag?.knock(6); }
    /* Knees give way: one drawing the other way, then down, faster and faster. */
    card.rotation.x = from.lean + (faceDown ? -0.22 : 0.12);
    await act.hold(thrown ? 0.5 : 1);
    await act.run(LENGTH[manner], (share) => lie(thrown ? share ** 1.6 : drop(share), thrown ? Math.sin(share * Math.PI) * 0.34 : 0), { stepped: false });
    teller.tell("fall", object.position, thrown ? 0.9 : 0.35, guest.id);
    if (manner === "page") return;
    actor.bend(0.16, 0);
    await act.run(STEP_SECONDS * 2, (share) => lie(1 - Math.sin(share * Math.PI) * 0.07, 0), { stepped: true });
  });
}

/** Lean of a figure at rest, for whoever stands up again. */
export const RESTING = -TUNING.lean;
