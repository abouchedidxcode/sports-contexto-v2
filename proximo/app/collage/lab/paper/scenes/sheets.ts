import type { BenchScene } from "../bench";
import type { Side } from "@/collage/paper/cut/outline";

/** High enough to be clear of the floor. */
const UP = 2.6;

/** Torn sheets over each other with tags and tape on them, the way the approved pictures are built. */
export const sheets: BenchScene = async (bench) => {
  const { paper, scene } = bench;
  const lay = (width: number, height: number, tint: string, at: readonly [number, number], turn: number, torn: readonly Side[], layer: number, crease = 0.3): void => {
    const sheet = paper.piece({ width, height, origin: [0.5, 0.5], torn, thickness: 0.014, flex: 3, crease, dots: 0.07, print: { paper: tint, stock: tint === "#1b1917" ? "black" : "cream" } });
    sheet.object.position.set(at[0], at[1] + UP, layer * 0.045);
    sheet.object.rotation.z = turn;
    sheet.bend(-0.05, 0.03);
    scene.add(sheet.object);
  };
  lay(7, 5, "#1b1917", [0, 0], 0, [], 0, 0.5);
  lay(6.4, 2.6, "#e6cfa4", [0, 0.6], 0, [], 1);
  lay(6.4, 1.3, "#1a7fc4", [-0.1, 1.62], 0.07, ["bottom"], 2);
  lay(6.4, 0.72, "#f2661f", [0, -0.28], 0.1, ["top", "bottom"], 3);
  lay(6.4, 1.4, "#f4e9d0", [0, -1.32], -0.02, ["top"], 4, 0.8);
  lay(1.6, 2, "#ef5aa5", [1.75, 0.6], -0.08, ["left"], 5);
  ["#2", "#38", "#510", "#2435"].forEach((text, index) => {
    const tag = paper.tag(text, { height: 0.42 });
    tag.object.position.set(-1.5 + index * 0.98, UP - 1.05 + (index % 2) * 0.1, 0.27);
    tag.object.rotation.z = (index % 2 ? -1 : 1) * 0.06;
    const tape = paper.tape(0.42, { width: 0.15, tint: index % 2 ? "#ef5aa5" : undefined });
    tape.object.position.set(-1.28 + index * 0.98, UP - 0.84 + (index % 2) * 0.1, 0.3);
    tape.object.rotation.z = -0.5 + index * 0.12;
    scene.add(tag.object, tape.object);
  });
  bench.frame([Number(bench.query.get("x") ?? 0), UP + Number(bench.query.get("y") ?? 0), 0], 4.4 / Number(bench.query.get("zoom") ?? 1), 3.8 / Number(bench.query.get("zoom") ?? 1), 0);
  return () => undefined;
};
