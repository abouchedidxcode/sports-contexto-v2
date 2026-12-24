import { BufferAttribute, BufferGeometry, Path, Shape, ShapeGeometry } from "three";

/** A rectangular ink frame with a real hole in its middle. */
export function createFrameGeometry(width: number, height: number, bar: number): BufferGeometry {
  const outer = new Shape();
  outer.moveTo(-width / 2, 0);
  outer.lineTo(width / 2, 0);
  outer.lineTo(width / 2, height);
  outer.lineTo(-width / 2, height);
  outer.closePath();
  const hole = new Path();
  hole.moveTo(-width / 2 + bar, bar);
  hole.lineTo(width / 2 - bar, bar);
  hole.lineTo(width / 2 - bar, height - bar);
  hole.lineTo(-width / 2 + bar, height - bar);
  hole.closePath();
  outer.holes.push(hole);
  return new ShapeGeometry(outer);
}

/** A padded U that hugs the lower edge of a board. */
export function createUShapeGeometry(width: number, height: number, sideHeight: number, bar: number): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, sideHeight);
  shape.lineTo(width / 2 - bar, sideHeight);
  shape.lineTo(width / 2 - bar, bar);
  shape.lineTo(-width / 2 + bar, bar);
  shape.lineTo(-width / 2 + bar, sideHeight);
  shape.lineTo(-width / 2, sideHeight);
  shape.closePath();
  return new ShapeGeometry(shape);
}

/** A small crown of paper wedges for the final spread. */
export function createRayGeometry(width: number, height: number, count: number): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let index = 0; index < count; index++) {
    const center = index / count * Math.PI * 2;
    const spread = 0.13 + (index % 3) * 0.025;
    const inner = 0.58 + (index % 2) * 0.18;
    const outer = Math.max(width, height) * (0.78 + (index % 4) * 0.1);
    const points = [
      [Math.cos(center - spread) * inner, height * 0.52 + Math.sin(center - spread) * inner],
      [Math.cos(center) * outer, height * 0.52 + Math.sin(center) * outer],
      [Math.cos(center + spread) * inner, height * 0.52 + Math.sin(center + spread) * inner],
    ] as const;
    for (const point of points) positions.push(point[0], point[1], 0);
    uvs.push(0, 0, 0.5, 1, 1, 0);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  const indices: number[] = [];
  for (let index = 0; index < count; index++) {
    const offset = index * 3;
    indices.push(offset, offset + 1, offset + 2);
  }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** The six tapered strokes behind a flying ball. */
export function createSpeedGeometry(radius: number): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let index = 0; index < 6; index++) {
    const y = (index - 2.5) * radius * 0.48;
    const length = radius * (2.3 + (index % 3) * 0.5);
    const start = radius * 0.6 + (index % 2) * radius * 0.18;
    const half = radius * (0.028 + (index % 2) * 0.012);
    const offset = positions.length / 3;
    positions.push(start, y - half, -radius * 0.06, start, y + half, -radius * 0.06, start + length, y, -radius * 0.06);
    uvs.push(0, 0, 0, 1, 1, 0.5);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  const indices: number[] = [];
  for (let index = 0; index < 6; index++) {
    const offset = index * 3;
    indices.push(offset, offset + 2, offset + 1);
  }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** A camera-facing ribbon for one dynamic rope network. */
export function createRibbonGeometry(segmentCount: number): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(segmentCount * 4 * 3), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(segmentCount * 4 * 2), 2));
  const indices: number[] = [];
  for (let segment = 0; segment < segmentCount; segment++) {
    const offset = segment * 4;
    indices.push(offset, offset + 1, offset + 2, offset + 1, offset + 3, offset + 2);
  }
  geometry.setIndex(indices);
  return geometry;
}

/** Rebuilds ribbon vertices while leaving the indexed topology and material alone. */
export function writeRibbonGeometry(geometry: BufferGeometry, points: readonly number[], width: number, zOffset: number): void {
  const positions = geometry.getAttribute("position") as BufferAttribute;
  const uvs = geometry.getAttribute("uv") as BufferAttribute;
  let segment = 0;
  const write = (a: number, b: number): void => {
    const ax = points[a * 3] ?? 0; const ay = points[a * 3 + 1] ?? 0; const az = (points[a * 3 + 2] ?? 0) + zOffset;
    const bx = points[b * 3] ?? 0; const by = points[b * 3 + 1] ?? 0; const bz = (points[b * 3 + 2] ?? 0) + zOffset;
    const dx = bx - ax; const dy = by - ay; const length = Math.max(0.001, Math.hypot(dx, dy)); const nx = -dy / length * width / 2; const ny = dx / length * width / 2;
    const offset = segment * 4;
    positions.setXYZ(offset, ax + nx, ay + ny, az); positions.setXYZ(offset + 1, ax - nx, ay - ny, az);
    positions.setXYZ(offset + 2, bx + nx, by + ny, bz); positions.setXYZ(offset + 3, bx - nx, by - ny, bz);
    uvs.setXY(offset, 0, 0); uvs.setXY(offset + 1, 1, 0); uvs.setXY(offset + 2, 0, 1); uvs.setXY(offset + 3, 1, 1);
    segment++;
  };
  for (let strand = 0; strand < 12; strand++) {
    const next = (strand + 1) % 12;
    for (let point = 0; point < 7; point++) {
      write(strand * 8 + point, next * 8 + point + 1);
      write(next * 8 + point, strand * 8 + point + 1);
    }
  }
  positions.needsUpdate = true;
  uvs.needsUpdate = true;
}
