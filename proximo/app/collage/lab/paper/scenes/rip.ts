import { PlaneGeometry } from "three";
import { RIP } from "@/collage/contract";
import type { BenchScene } from "../bench";
import type { Pose } from "../mannequin";
import { POSES } from "../mannequin";
import { actor, FACES } from "./shared";

const ACTS = { hit: [0.3, 0.85, 1.05], peel: [0.06, 1.35, 0.9] } as const;

/** Progress at this second, driven the way the director does it: cracks, rip, fall. */
function amountAt(manner: "hit" | "peel", seconds: number): number {
  const [crack, open, fall] = ACTS[manner];
  if (seconds < crack) return (seconds / crack) * RIP.cracked;
  if (seconds < crack + open) return RIP.cracked + ((seconds - crack) / open) * (RIP.open - RIP.cracked);
  return Math.min(RIP.open + ((seconds - crack - open) / fall) * (RIP.landed - RIP.open), RIP.landed);
}

/** The black paper tearing off a player. ?at=0.4 holds one moment, ?manner=peel, ?pose=stance, ?face=2, ?pitch=, ?zoom=. */
export const rip: BenchScene = async (bench) => {
  const { query, paper, scene } = bench;
  const manner = query.get("manner") === "peel" ? "peel" : "hit";
  const pose = (query.get("pose") ?? "stand") as keyof typeof POSES;
  const floor = paper.cover(new PlaneGeometry(14, 9).rotateX(-Math.PI / 2).translate(0, 0, 3), { width: 14, height: 9, print: { paper: query.get("floor") ?? "#f2661f" }, castShadow: false, crease: 0.4 });
  const wall = paper.cover(new PlaneGeometry(14, 8).translate(0, 4, -1.5), { width: 14, height: 8, print: { paper: query.get("wall") ?? "#1a7fc4" }, castShadow: false, crease: 0.4 });
  scene.add(floor.object, wall.object);
  const player = await actor(bench, pose, { skin: "#8d5a3c", jersey: "#ea3d25", trim: "#f8b913" }, FACES[Number(query.get("face") ?? 0)] ?? null, manner === "hit" ? 0 : 1);
  const joints: Pose = POSES[pose];
  const from = manner === "hit" ? [(joints.chest[0] / (player.shape.aspect * player.height)) + player.origin[0], player.origin[1] - joints.chest[1] / player.height] as const : [0.5, 0] as const;
  const tear = paper.tear({ shape: player.shape, height: player.height, parts: player.cover, from: [from[0] + 0.05, from[1]], manner, seed: Number(query.get("seed") ?? 7), strips: query.has("strips") ? Number(query.get("strips")) : undefined });
  player.root.add(tear.object);
  const zoom = Number(query.get("zoom") ?? 1);
  bench.frame([0, 1.05, 0], 3.6 / zoom, 4 / zoom, Number(query.get("pitch") ?? 14));
  const held = query.get("at");
  if (query.has("hush")) { paper.hush?.(Number(query.get("hush"))); player.body.print({ loud: 1 }); player.head?.print({ loud: 1 }); }
  return (clock) => { tear.progress(held === null ? amountAt(manner, clock.step % 3.4) : Number(held)); };
};
