import { PlaneGeometry } from "three";
import type { BenchScene } from "../bench";
import { actor, FACES } from "./shared";

/** Players in team colours on a printed floor. */
export const figures: BenchScene = async (bench) => {
  const floor = bench.paper.cover(new PlaneGeometry(14, 14).rotateX(-Math.PI / 2), { width: 14, height: 14, print: { paper: "#f2661f" }, castShadow: false, crease: Number(bench.query.get("crease") ?? 0.8) });
  bench.scene.add(floor.object);
  const dunk = await actor(bench, "dunk", { skin: "#8d5a3c", jersey: "#1a7fc4", trim: "#f2661f" }, FACES[0], 1);
  dunk.root.position.set(1.2, 0.25, -0.4);
  const stance = await actor(bench, "stance", { skin: "#a8714d", jersey: "#f8b913", trim: "#5a34b3" }, FACES[2], 1);
  stance.root.position.set(-1.1, 0, 0.5);
  const run = await actor(bench, "run", { skin: "#6b412b", jersey: "#0f7f7a", trim: "#f4e9d0" }, FACES[1], 0);
  run.root.position.set(1.0, 0, 2.2);
  const stand = await actor(bench, "stand", { skin: "#c98f68", jersey: "#d3211c", trim: "#17120f" }, FACES[3], 0);
  stand.root.position.set(-1.3, 0, 2.6);
  bench.frame([0, 1.1, 0.9], 4.6, 5.6, Number(bench.query.get("pitch") ?? 24));
  return () => undefined;
};
