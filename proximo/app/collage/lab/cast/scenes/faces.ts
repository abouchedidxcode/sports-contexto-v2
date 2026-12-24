import { MYSTERY_Z } from "@/collage/contract";
import { Cutout } from "@/collage/cast/cutout";
import { createCasting } from "@/collage/cast/people";
import { TUNING } from "@/collage/cast/tuning";
import { restShot } from "@/collage/director/shots";
import type { LabScene } from ".";
import { layCourt } from "../court";
import { picks } from "../people";

const STARS = ["michael-jordan", "allen-iverson", "shaquille-o-neal", "stephen-curry", "lebron-james", "kobe-bryant", "dennis-rodman", "larry-bird", "magic-johnson", "yao-ming"];

/** Can a fan name them? Players side by side in the playing view, without tags. `?who=ids`, `?z=` row on the court, `?colour=1`. */
export const faces: LabScene = async (stage, query) => {
  const { context } = stage;
  layCourt(stage);
  const casting = createCasting(context);
  await casting.ready;
  const who = await picks(query.get("who")?.split(",") ?? STARS);
  const [row, gap] = [Number(query.get("z") ?? MYSTERY_Z), Number(query.get("gap") ?? 1.15)];
  const cutouts = await Promise.all(who.map(async (pick, i) => {
    const person = casting.meet(pick);
    const cutout = new Cutout(context, person, { print: { news: query.get("colour") === "1" ? 0 : 1 } });
    const move = context.moves.move("stand", { hand: person.look.hand, seed: i / 9 });
    cutout.show(move.pose(i * 5, person.bones));
    cutout.card.rotation.x = -TUNING.lean;
    cutout.stand();
    cutout.object.position.set((i - (who.length - 1) / 2) * gap, 0, row);
    context.scene.add(cutout.object);
    cutout.wear(await casting.heads.take(pick.id));
    cutout.step(0);
    return cutout;
  }));
  stage.rig.set(restShot(stage.rig.frame));
  return { colour: () => { for (const cutout of cutouts) cutout.print({ news: 0 }); }, newsprint: () => { for (const cutout of cutouts) cutout.print({ news: 1 }); } };
};
