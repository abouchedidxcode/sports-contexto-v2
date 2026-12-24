import { Vector3 } from "three";
import { ROUND_PALETTES } from "@/collage/contract";
import type { BenchScene } from "../bench";

/** Letters, tags, tape and flying paper. */
export const words: BenchScene = async (bench) => {
  ["SWISH", "BUCKET", "WORKED IT", "LATE CLOCK"].forEach((word, index) => {
    const palette = ROUND_PALETTES[index];
    if (!palette) return;
    const { object } = bench.paper.letters(word, { size: 0.5, palette });
    object.position.set(0, 2.6 - index * 0.62, 0);
    bench.scene.add(object);
  });
  ["#2", "#38", "#510", "#2435"].forEach((text, index) => {
    const tag = bench.paper.tag(text, { height: 0.36 });
    tag.object.position.set(-1.35 + index * 0.92, 0.2, 0);
    tag.object.rotation.z = (index % 2 ? -1 : 1) * 0.06;
    const tape = bench.paper.tape(0.34, { width: 0.12 });
    tape.object.position.set(-1.62 + index * 0.92, 0.38, 0.02);
    tape.object.rotation.z = 0.5;
    bench.scene.add(tag.object, tape.object);
  });
  bench.frame([0, 1.4, 0], 4.2, 4, 0);
  let due = 0;
  return (clock) => {
    if (clock.now < due) return;
    due = clock.now + 2.5;
    bench.paper.burst("confetti", new Vector3(0, 1.2, 0.3), { count: 60, power: 1.2, tints: ["#ea3d25", "#ef5aa5", "#f4e9d0", "#bfdc1e"] });
    bench.paper.burst("dots", new Vector3(0, 0.6, 0.3), { count: 30, tints: ["#17120f"] });
  };
};
