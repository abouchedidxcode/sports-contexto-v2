import type { MoveName, RoundView } from "@/collage/contract";
import { Cutout } from "@/collage/cast/cutout";
import { createCasting } from "@/collage/cast/people";
import { TUNING } from "@/collage/cast/tuning";
import { restShot } from "@/collage/director/shots";
import type { LabScene } from ".";
import { picks } from "../people";

const round = (index: number): RoundView => ({ index, title: "", guesses: [], hints: [], links: [], chain: [], answer: null });

/**
 * Players on a real court in the playing view, everybody in the stance picked for them. `?who=ids`, `?at=x:z,x:z` places, `?round=1`, `?colour=1`,
 * `?moves=hips,shrug` other poses than their own, `?close=1.2` closer by this much, `?look=x:y:z` where to look when closer, `?step=0`.
 */
export const row: LabScene = async (stage, query) => {
  const { context, world, rig } = stage;
  const place = round(Number(query.get("round") ?? 1));
  stage.send({ type: "open", round: place });
  const opening = world.open(place);
  opening.finish();
  await opening.done;
  const casting = createCasting(context);
  await casting.ready;
  const who = await picks((query.get("who") ?? "").split(","));
  const spots = (query.get("at") ?? "").split(",").map((spot) => spot.split(":").map(Number));
  const poses = (query.get("moves") ?? "").split(",") as MoveName[];
  const steps = (query.get("step") ?? "0").split(",").map(Number);
  const cutouts = await Promise.all(who.map(async (pick, i) => {
    const person = casting.meet(pick);
    const cutout = new Cutout(context, person, { detail: query.get("detail") === "hero" ? "hero" : "court", colour: query.get("colour") === "1" });
    const move = context.moves.move(poses[i] || person.costume?.stance || "stand", { hand: person.look.hand, seed: ((i * 0.37) % 1) });
    cutout.show(move.pose((steps[i] ?? i * 3) % move.steps, person.bones));
    cutout.card.rotation.x = -TUNING.lean;
    cutout.stand();
    const [x, z] = spots[i] ?? [(i - (who.length - 1) / 2) * 0.86, 2.4];
    cutout.object.position.set(x ?? 0, world.floorAt(x ?? 0, z ?? 0), z ?? 0);
    context.scene.add(cutout.object);
    cutout.wear(await casting.heads.take(pick.id));
    cutout.step(0);
    return cutout;
  }));
  const shot = restShot(rig.frame);
  const close = Number(query.get("close") ?? 1);
  const target = query.get("look")?.split(":").map(Number) as [number, number, number] | undefined;
  rig.set({ ...shot, width: shot.width / close, height: shot.height / close, target: target ?? shot.target });
  return { colour: () => { for (const cutout of cutouts) cutout.print({ news: 0 }); }, newsprint: () => { for (const cutout of cutouts) cutout.print({ news: 1 }); } };
};
