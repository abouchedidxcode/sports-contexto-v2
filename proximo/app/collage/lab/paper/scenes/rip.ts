import type { BenchScene } from "../bench";
import { shapeOf } from "./shared";
import type { Bodies } from "./shared";
import { body } from "./shared";

/** The black paper tearing off a figure. ?at=0.4 holds one moment, ?manner=peel. */
export const rip: BenchScene = async (bench) => {
  const bodies = await bench.json<Bodies>("art/bodies/bodies.json");
  const plate = bodies?.["mystery"];
  if (!bodies || !plate) return () => undefined;
  await body(bench, bodies, "mystery", 2, ["#1a7fc4", "#f2661f", "#8d5a3c"], 0);
  const manner = bench.query.get("manner") === "peel" ? "peel" : "hit";
  const tear = bench.paper.tear({ shape: shapeOf(plate), height: 2, origin: [plate.feet.x, plate.feet.y], from: [0.45, 0.35], manner });
  tear.object.position.z = 0.03;
  bench.scene.add(tear.object);
  bench.frame([0, 0.95, 0], 2.6, 2.9, 8);
  const held = bench.query.get("at");
  return (clock) => { tear.progress(held === null ? (clock.now / (manner === "hit" ? 0.8 : 2.4)) % 1.4 : Number(held)); };
};
