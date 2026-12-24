import { Group } from "three";
import { MYSTERY_Z, RIP, type MoveName, type PickView, type RoundView, type TearPart } from "@/collage/contract";
import { Cutout } from "@/collage/cast/cutout";
import { createCasting } from "@/collage/cast/people";
import { TUNING } from "@/collage/cast/tuning";
import { HERO_SPOT } from "@/collage/director/hero";
import { angleFor, portraitShot } from "@/collage/director/shots";
import { TIMING } from "@/collage/director/timing";
import type { LabStage } from "@/collage/engine/lab";
import { costumeOf } from "@/collage/set";

const round = (index: number): RoundView => ({ index, title: "", guesses: [], hints: [], links: [], chain: [], answer: null });

/** The black sheets for a real cut-out: one over the body, one over the head, where the head sits right now. */
export function sheetsOver(cutout: Cutout): TearPart[] {
  const { picture, head } = cutout;
  if (!picture) return [];
  const sheets: TearPart[] = [{ shape: picture.shape, height: picture.height, origin: picture.origin, mask: picture.ink }];
  const neck = cutout.card.children.find((child) => child instanceof Group);
  if (!head || !neck) return sheets;
  const height = head.height * TUNING.headSize;
  sheets.push({ shape: head.shape, height, origin: head.pin, mask: head.mask ?? head.photo, at: [neck.position.x, neck.position.y], turn: neck.rotation.z, depth: neck.position.z + Math.sin(TUNING.headOut) * height * 0.8 });
  return sheets;
}

/**
 * The rip as the game shows it: a real player in the real place, filmed by the director's own picture.
 * ?who=michael-jordan, ?manner=peel, ?round=1, ?move=stand&step=0, ?seed=7, ?strips=8, ?hush=0 keeps the page in colour, ?at=0.3 holds one moment, ?close=1.5, ?edge=0 peels from the top.
 */
export async function ripOnCourt(stage: LabStage, query: URLSearchParams): Promise<void> {
  const { context, world, rig } = stage;
  const { paper, moves, motions } = context;
  const place = round(Number(query.get("round") ?? 1));
  stage.send({ type: "open", round: place });
  const opening = world.open(place);
  opening.finish();
  await opening.done;
  const casting = createCasting(context);
  await Promise.all([casting.ready, context.figures.ready, paper.ready]);
  const id = query.get("who") ?? "michael-jordan";
  const costume = costumeOf(id);
  const pick: PickView = { id, name: id, team: costume?.team ?? "CHI", group: "G" };
  const person = casting.meet(pick);
  const manner = query.get("manner") === "peel" ? "peel" : "hit";
  const cutout = new Cutout(context, person, { detail: "hero", colour: manner === "hit", print: { loud: 1 } });
  const move = moves.move((query.get("move") ?? "stand") as MoveName, { hand: person.look.hand, seed: 0.4 });
  cutout.show(move.pose(Number(query.get("step") ?? 0) % move.steps, person.bones));
  cutout.wear(await casting.heads.take(id));
  cutout.card.rotation.x = -TUNING.lean;
  cutout.stand();
  cutout.object.position.set(0, world.floorAt(0, MYSTERY_Z), MYSTERY_Z);
  cutout.step(0);
  context.scene.add(cutout.object);

  const { picture, shown } = cutout;
  if (!picture || !shown) return;
  const [chestX, chestY] = shown.at.chest;
  const from = manner === "hit" ? [picture.origin[0] + (chestX + 0.04) / picture.width, picture.origin[1] - (chestY - 0.05) / picture.height] as const : [0.5, Number(query.get("edge") ?? 1)] as const;
  const began = performance.now();
  const tear = paper.tear({ shape: picture.shape, height: picture.height, parts: sheetsOver(cutout), from, manner, seed: Number(query.get("seed") ?? 7), strips: query.has("strips") ? Number(query.get("strips")) : undefined });
  document.body.dataset.cutMs = (performance.now() - began).toFixed(1);
  cutout.card.add(tear.object);

  const { lens } = angleFor(rig.frame);
  const shot = portraitShot(rig.frame, HERO_SPOT, person.tall, { pitch: 15, yaw: -3, lens }, 0.02);
  const close = Number(query.get("close") ?? 1);
  rig.set({ ...shot, width: shot.width / close, height: shot.height / close });
  const hush = Number(query.get("hush") ?? (manner === "hit" ? 1 : 0));
  paper.hush?.(hush);
  const held = query.get("at");
  if (held !== null) { tear.progress(Number(held)); return; }
  const acts = manner === "hit" ? [TIMING.solve.crack, TIMING.solve.rip, 1.05] as const : [0.06, TIMING.pass.peel, 0.9] as const;
  const whole = acts[0] + acts[1] + acts[2];
  const play = async (): Promise<void> => {
    await motions.run(whole, (share) => tear.progress(amountAt(acts, share * whole)), { stepped: true }).done;
    await motions.wait(1.2).done;
    if (query.get("loop") !== "0") { tear.progress(0); void play(); }
  };
  void play();
}

/** How far the rip is at this second, when its three acts take this long. */
function amountAt([crack, open, fall]: readonly [number, number, number], seconds: number): number {
  if (seconds < crack) return (seconds / crack) * RIP.cracked;
  if (seconds < crack + open) return RIP.cracked + ((seconds - crack) / open) * (RIP.open - RIP.cracked);
  return Math.min(RIP.open + ((seconds - crack - open) / fall) * (RIP.landed - RIP.open), RIP.landed);
}
