import type { CutShape, Piece, Point } from "@/collage/contract";
import type { Bench } from "../bench";

export interface BodyPlate { w: number; h: number; outline: Point[]; holes: Point[][]; neck: { x: number; y: number; angle: number; width: number }; ball: { x: number; y: number; r: number } | null; feet: { x: number; y: number }; chest: { x: number; y: number; width: number; angle: number } }
export type Bodies = Record<string, BodyPlate>;

export const shapeOf = (plate: BodyPlate): CutShape => ({ aspect: plate.w / plate.h, outline: plate.outline, holes: plate.holes });

/** One printed body standing at a point. */
export async function body(bench: Bench, bodies: Bodies, pose: string, height: number, spots: readonly [string, string, string], news: number): Promise<Piece | null> {
  const plate = bodies[pose];
  if (!plate) return null;
  const [ink, key] = await Promise.all([bench.texture(`art/bodies/${pose}-ink.webp`), bench.texture(`art/bodies/${pose}-key.webp`)]);
  const piece = bench.paper.piece({ shape: shapeOf(plate), height, origin: [plate.feet.x, plate.feet.y], flex: 6, print: { ink, key, spots, news } });
  bench.scene.add(piece.object);
  return piece;
}
