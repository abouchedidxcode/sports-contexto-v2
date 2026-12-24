import { ROUND_PALETTES } from "@/collage/contract";
import type { BenchScene } from "../bench";

const UP = 2.6;

/** Every word of the game that is cut out of magazines, on the papers of its round, and tags with tape. */
export const words: BenchScene = async (bench) => {
  const { paper, scene, query } = bench;
  const wall = paper.piece({ width: 8, height: 8, origin: [0.5, 0.5], thickness: 0.014, crease: 0.6, print: { paper: query.get("wall") ?? "#e6cfa4" } });
  wall.object.position.set(0, UP, 0);
  scene.add(wall.object);
  (query.get("words") ?? "SWISH,BUCKET,WORKED IT,LATE CLOCK").split(",").forEach((word, index) => {
    const palette = ROUND_PALETTES[(index + Number(query.get("from") ?? 0)) % ROUND_PALETTES.length];
    if (!palette) return;
    const { object } = paper.letters(word, { size: 0.62, palette });
    object.position.set(0, UP + 1.35 - index * 0.78, 0.05);
    scene.add(object);
  });
  ["#2", "#38", "#510", "#2,435"].forEach((text, index) => {
    const tag = paper.tag(text, { height: 0.44, tint: index === 1 ? "#f2661f" : undefined });
    tag.object.position.set(-1.5 + index * 0.98, UP - 1.82, 0.03);
    tag.object.rotation.z = (index % 2 ? -1 : 1) * 0.06;
    const tape = paper.tape(0.34, { width: 0.13, tint: index % 2 ? undefined : "#ef5aa5" });
    tape.object.position.set(-1.72 + index * 0.98, UP - 1.62, 0.05);
    tape.object.rotation.z = 0.5;
    scene.add(tag.object, tape.object);
  });
  const zoom = Number(query.get("zoom") ?? 1);
  bench.frame([Number(query.get("x") ?? 0), UP - 0.2 + Number(query.get("y") ?? 0), 0], 4.4 / zoom, 4.2 / zoom, 0);
  return () => undefined;
};
