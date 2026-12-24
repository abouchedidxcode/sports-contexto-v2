import type { BenchScene } from "../bench";
import { actor, FACES } from "./shared";

/** The black paper tearing off a player. ?at=0.4 holds one moment, ?manner=peel. */
export const rip: BenchScene = async (bench) => {
  const player = await actor(bench, "stand", { skin: "#8d5a3c", jersey: "#1a7fc4", trim: "#f2661f" }, FACES[0], 0);
  const manner = bench.query.get("manner") === "peel" ? "peel" : "hit";
  const tear = bench.paper.tear({ shape: player.shape, height: player.height, origin: player.origin, from: [0.45, 0.35], manner });
  tear.object.position.z = 0.03;
  bench.scene.add(tear.object);
  bench.frame([0, 1.05, 0], 2.8, 3.2, 8);
  const held = bench.query.get("at");
  return (clock) => { tear.progress(held === null ? (clock.now / (manner === "hit" ? 0.8 : 2.4)) % 1.4 : Number(held)); };
};
