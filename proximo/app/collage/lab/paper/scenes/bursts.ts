import { PlaneGeometry, Vector3 } from "three";
import type { BurstKind } from "@/collage/contract";
import type { BenchScene } from "../bench";
import { actor, FACES } from "./shared";

interface Throw { kind: BurstKind; at: Vector3; count: number; power: number; up: number; spread: number; tints?: readonly string[] }
const LOUD = ["#f2661f", "#1a7fc4", "#f4e9d0"] as const;
/** The same numbers the cast and the director use. */
const THROWS: Record<string, readonly Throw[]> = {
  landing: [
    { kind: "dust", at: new Vector3(0, 0.05, 1.2), count: 22, power: 0.9, up: 0.25, spread: 1 },
    { kind: "dots", at: new Vector3(0, 0.05, 1.2), count: 22, power: 1, up: 0.7, spread: 1, tints: ["#17120f", "#1a7fc4", "#17120f"] },
  ],
  confetti: [
    { kind: "confetti", at: new Vector3(-2.2, 0.3, 1.6), count: 26, power: 1.15, up: 1.3, spread: 0.5, tints: LOUD },
    { kind: "confetti", at: new Vector3(2.2, 0.3, 1.6), count: 26, power: 1.15, up: 1.3, spread: 0.5, tints: LOUD },
  ],
  scraps: [{ kind: "scraps", at: new Vector3(0, 1.3, 1), count: 24, power: 1, up: 0.8, spread: 0.8, tints: ["#1b1917", "#1b1917", "#f4e9d0"] }],
};

/** Flying paper around a figure, thrown again every five seconds. ?throw=landing, confetti or scraps. */
export const bursts: BenchScene = async (bench) => {
  const floor = bench.paper.cover(new PlaneGeometry(14, 14).rotateX(-Math.PI / 2), { width: 14, height: 14, print: { paper: bench.query.get("floor") ?? "#f2661f" }, castShadow: false, crease: 0.6 });
  bench.scene.add(floor.object);
  const someone = await actor(bench, "dunk", { skin: "#8d5a3c", jersey: "#1a7fc4", trim: "#f4e9d0" }, FACES[0], 0);
  someone.root.position.set(0, 0, 0.4);
  someone.root.rotation.x = -0.2;
  bench.frame([0, 1.4, 0.8], 5.2, 6.4, Number(bench.query.get("pitch") ?? 16));
  const wanted = (bench.query.get("throw") ?? "landing,confetti,scraps").split(",");
  let [due, turn] = [0, 0];
  return (clock) => {
    if (clock.now < due) return;
    due = clock.now + 5;
    const name = wanted[turn++ % wanted.length] ?? "landing";
    for (const { kind, at, ...rest } of THROWS[name] ?? []) bench.paper.burst(kind, at, rest);
  };
};
