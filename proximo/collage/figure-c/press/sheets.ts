import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from "three";
import { GRID, patchIndex, type Patch } from "../solid/patches";

/** Sheets whose rings run up the body instead of outwards. Their triangles are turned round, so that outside is outside everywhere. */
const UPWARD: ReadonlySet<Patch> = new Set<Patch>(["torso", "neck", "jersey"]);

/** One mesh with a grid for every sheet. A vertex only knows its sheet, its ring and its angle; the shader finds the place. Small prints take fewer angles and skip rings. */
export function sheetGeometry(patches: readonly Patch[], share: number, stride = 1): BufferGeometry {
  const slots: number[] = [];
  const faces: number[] = [];
  for (const patch of patches) {
    const [all, full] = GRID[patch];
    const places = Array.from({ length: all }, (_, ring) => ring).filter((ring) => ring % stride === 0 || ring === all - 1);
    const rings = places.length;
    const segments = Math.max(8, Math.round((full * share) / 4) * 4);
    const first = slots.length / 4;
    const id = patchIndex(patch);
    for (const ring of places) {
      for (let step = 0; step <= segments; step++) {
        const angle = ((step % segments) / segments) * Math.PI * 2;
        slots.push(id, ring, Math.cos(angle), Math.sin(angle));
      }
    }
    const row = segments + 1;
    const turned = UPWARD.has(patch);
    for (let ring = 0; ring < rings - 1; ring++) {
      for (let step = 0; step < segments; step++) {
        const a = first + ring * row + step;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        if (turned) faces.push(a, c, b, b, c, d);
        else faces.push(a, b, c, b, d, c);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("slot", new BufferAttribute(new Float32Array(slots), 4));
  geometry.setIndex(new BufferAttribute(slots.length / 4 > 65535 ? new Uint32Array(faces) : new Uint16Array(faces), 1));
  geometry.boundingSphere = new Sphere(new Vector3(), 1e6);
  return geometry;
}
