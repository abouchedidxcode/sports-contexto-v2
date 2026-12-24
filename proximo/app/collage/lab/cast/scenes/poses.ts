import { PlaneGeometry } from "three";
import { MOVE_NAMES, type MoveName } from "@/collage/contract";
import { createCasting } from "@/collage/cast/people";
import { Cutout } from "@/collage/cast/cutout";
import type { LabScene } from ".";
import { FAMILIAR, picks } from "../people";

/**
 * Bodies with their heads on, in rows. `?moves=dunk,run` or all of them, `?who=ids`, `?at=0..1` share of the way through the move,
 * `?colour=1`, `?columns=6`, `?blackout=1`.
 */
export const poses: LabScene = async (stage, query) => {
  const { context } = stage;
  const casting = createCasting(context);
  await casting.ready;
  const names = (query.get("moves")?.split(",") ?? [...MOVE_NAMES]) as MoveName[];
  const who = await picks(query.get("who")?.split(",") ?? FAMILIAR);
  const columns = Number(query.get("columns") ?? 6);
  const at = Number(query.get("at") ?? 0.6);
  const rows = Math.ceil(names.length / columns);
  const [wide, tall] = [1.75, 3.35];
  const wall = context.paper.cover(new PlaneGeometry(columns * wide + 6, rows * tall + 6), { width: columns * wide + 6, height: rows * tall + 6, print: { paper: query.get("wall") ?? "#f2661f" }, castShadow: false });
  wall.object.position.set(0, (rows * tall) / 2, -0.4);
  context.scene.add(wall.object);
  await Promise.all(names.map(async (name, i) => {
    const pick = who[i % who.length];
    if (!pick) return;
    const person = casting.meet(pick);
    const cutout = new Cutout(context, person, { print: { news: query.get("colour") === "1" ? 0 : 1, blackout: query.get("blackout") === "1" ? 1 : 0 } });
    const move = context.moves.move(name, { hand: person.look.hand, rim: [0.6, 3.05, -0.4], seed: 0.4 });
    const step = Math.min(move.steps - 1, Math.floor(at * move.steps));
    cutout.show(move.pose(step, person.bones));
    cutout.object.position.set((i % columns - (columns - 1) / 2) * wide, (rows - 1 - Math.floor(i / columns)) * tall + 0.25, 0);
    context.scene.add(cutout.object);
    cutout.wear(await casting.heads.take(pick.id));
    cutout.step(0);
  }));
  await stage.rig.move({ target: [0, (rows * tall) / 2, 0], width: columns * wide + 0.4, height: rows * tall + 0.3, pitch: Number(query.get("pitch") ?? 0), yaw: Number(query.get("yaw") ?? 0), lens: 22 }, 0).done;
  return {};
};
