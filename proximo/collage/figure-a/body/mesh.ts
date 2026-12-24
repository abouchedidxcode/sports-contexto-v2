import { BufferAttribute, BufferGeometry } from "three";
import type { Plan, Tube } from "./plan";

/** All tubes in one mesh. A point only knows its ring and its place around it, everything else comes from the pose. */
export function tubeGeometry(plan: Plan): BufferGeometry {
  let points = 0; let triangles = 0;
  for (const tube of plan.all) { points += tube.rings * (tube.around + 1); triangles += (tube.rings - 1) * tube.around * 2; }
  const spot = new Float32Array(points * 4);
  const turn = new Float32Array(points);
  const index = new Uint32Array(triangles * 3);
  let point = 0; let corner = 0;
  const weave = (tube: Tube): void => {
    const start = point;
    for (let ring = 0; ring < tube.rings; ring++) {
      for (let i = 0; i <= tube.around; i++) {
        const share = i / tube.around;
        const angle = share * Math.PI * 2;
        spot[point * 4] = tube.first + ring; spot[point * 4 + 1] = Math.cos(angle); spot[point * 4 + 2] = Math.sin(angle); spot[point * 4 + 3] = tube.part;
        turn[point] = share;
        point++;
      }
    }
    const row = tube.around + 1;
    for (let ring = 0; ring < tube.rings - 1; ring++) {
      for (let i = 0; i < tube.around; i++) {
        const a = start + ring * row + i;
        index[corner++] = a; index[corner++] = a + 1; index[corner++] = a + row;
        index[corner++] = a + 1; index[corner++] = a + row + 1; index[corner++] = a + row;
      }
    }
  };
  for (const tube of plan.all) weave(tube);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points * 3), 3));
  geometry.setAttribute("aSpot", new BufferAttribute(spot, 4));
  geometry.setAttribute("aTurn", new BufferAttribute(turn, 1));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}
