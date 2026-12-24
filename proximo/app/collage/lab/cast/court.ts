import { CylinderGeometry, PlaneGeometry, RingGeometry, TorusGeometry } from "three";
import { BOARD_Z, COURT_HALF_WIDTH, HALF_COURT_Z, MYSTERY_Z, RIM_HEIGHT, RIM_RADIUS, ZONE_BAND, type Piece } from "@/collage/contract";
import type { LabStage } from "@/collage/engine/lab";

/** A bare court with the right measurements, for looking at the cast without the world stream's work around it. */
export function layCourt(stage: LabStage): readonly Piece[] {
  const { paper, scene, palette } = stage.context;
  const deep = HALF_COURT_Z + 3;
  const floor = paper.cover(new PlaneGeometry(COURT_HALF_WIDTH * 2, deep).rotateX(-Math.PI / 2), { width: COURT_HALF_WIDTH * 2, height: deep, print: { paper: palette.spot1 }, castShadow: false });
  floor.object.position.set(0, -0.03, HALF_COURT_Z - deep / 2);
  const tints = [palette.cream, palette.spot2, palette.cream, palette.spot2];
  const bands = [ZONE_BAND.three, ZONE_BAND.midrange, ZONE_BAND.paint, ZONE_BAND.rim].map(([near, far], i) => {
    const band = paper.cover(new RingGeometry(near, far - 0.12, 72, 1, Math.PI, Math.PI).rotateX(-Math.PI / 2), { width: far * 2, height: far * 2, print: { paper: tints[i] as string }, castShadow: false });
    band.object.position.set(0, -0.02 + i * 0.001, MYSTERY_Z);
    return band;
  });
  const board = paper.piece({ width: 1.85, height: 1.15, origin: [0.5, 0.5], print: { paper: palette.cream } });
  board.object.position.set(0, RIM_HEIGHT + 0.42, BOARD_Z);
  const rim = paper.cover(new TorusGeometry(RIM_RADIUS, 0.035, 8, 40).rotateX(Math.PI / 2), { width: 1, height: 0.2, print: { paper: palette.spot2 } });
  rim.object.position.set(0, RIM_HEIGHT, 0);
  const post = paper.cover(new CylinderGeometry(0.07, 0.07, RIM_HEIGHT, 8), { width: 0.4, height: RIM_HEIGHT, print: { paper: palette.night } });
  post.object.position.set(0, RIM_HEIGHT / 2, BOARD_Z - 0.3);
  const all = [floor, ...bands, board, rim, post];
  for (const piece of all) scene.add(piece.object);
  return all;
}
