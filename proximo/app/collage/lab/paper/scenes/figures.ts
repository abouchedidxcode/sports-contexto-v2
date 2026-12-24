import { PlaneGeometry } from "three";
import type { BenchScene } from "../bench";
import { body } from "./shared";
import type { Bodies } from "./shared";

/** Bodies in team colours on a printed floor. */
export const figures: BenchScene = async (bench) => {
  const bodies = await bench.json<Bodies>("art/bodies/bodies.json");
  if (!bodies) return () => undefined;
  const floor = bench.paper.cover(new PlaneGeometry(9, 7).rotateX(-Math.PI / 2), { width: 9, height: 7, print: { paper: "#f2661f" }, castShadow: false });
  bench.scene.add(floor.object);
  const cast: [string, number, number, readonly [string, string, string], number][] = [
    ["dunk", -1.7, -0.6, ["#1a7fc4", "#f2661f", "#8d5a3c"], 1],
    ["stance", 0.9, 0.2, ["#f8b913", "#5a34b3", "#a8714d"], 1],
    ["run", -0.9, 1.4, ["#0f7f7a", "#f4e9d0", "#6b412b"], 0],
    ["shrug", 1.7, 1.6, ["#d3211c", "#17120f", "#c98f68"], 0],
  ];
  for (const [pose, x, z, spots, news] of cast) {
    const piece = await body(bench, bodies, pose, 1.6, spots, news);
    piece?.object.position.set(x, 0, z);
  }
  bench.frame([0, 0.8, 0.4], 5.2, 5, 24);
  return () => undefined;
};
