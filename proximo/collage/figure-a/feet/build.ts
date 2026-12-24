import { BufferAttribute, BufferGeometry } from "three";
import { HEEL_END, LASTS, leather, soleBottom, soleHalf, soleTop, TIP_END, type Last, type ShoeName } from "./last";

/** What a point of the shoe belongs to. The shader reads the same numbers. */
export const PIECE = { leather: 0, sole: 1, under: 2, tongue: 3, lining: 4 } as const;

/** Collects a shape made of rows of points, each row closed around. */
class Weaver {
  readonly position: number[] = []; readonly normal: number[] = []; readonly spot: number[] = []; readonly index: number[] = [];

  point(x: number, y: number, z: number, nx: number, ny: number, nz: number, piece: number, along: number, around: number): void {
    const size = Math.hypot(nx, ny, nz) || 1;
    this.position.push(x, y, z); this.normal.push(nx / size, ny / size, nz / size); this.spot.push(piece, along, around, 0);
  }

  /** Joins the newest rows of `around + 1` points. */
  join(rows: number, around: number, flip = false): void {
    const row = around + 1; const start = this.position.length / 3 - rows * row;
    for (let r = 0; r < rows - 1; r++) {
      for (let i = 0; i < around; i++) {
        const a = start + r * row + i;
        if (flip) this.index.push(a, a + row, a + 1, a + 1, a + row, a + row + 1); else this.index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
      }
    }
  }
}

const AROUND = 30;
const smooth = (from: number, to: number, value: number): number => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t); };

/** Middle line from the tip over the ball to the heel and up the ankle, with the way it runs. `t` 0 to 1. */
function spine(t: number, top: number): readonly [number, number, number, number] {
  const flatEnd = 0.52; const turnEnd = 0.78;
  if (t < flatEnd) { const s = t / flatEnd; return [0.13 + 0.12 * s * s, 0.7 - 0.52 * s, 0.1 + 0.12 * s, -1]; }
  if (t < turnEnd) {
    const s = (t - flatEnd) / (turnEnd - flatEnd); const a = (s * Math.PI) / 2;
    return [0.25 + (1 - Math.cos(a)) * 0.13, 0.18 - Math.sin(a) * 0.235, Math.sin(a) + 0.22 * (1 - s), -Math.cos(a)];
  }
  const s = (t - turnEnd) / (1 - turnEnd);
  return [0.38 + (top - 0.38) * s, -0.055, 1, 0];
}

function upper(weaver: Weaver, last: Last): void {
  const rings = 34; const e = 0.002;
  const top = Math.max(last.back, last.front);
  const lips = [[1, 0.012, 0.98], [1, 0.014, 0.9], [1, 0.004, 0.8], [1, -0.07, 0.74]] as const;
  for (let r = 0; r < rings + lips.length; r++) {
    const lip = r >= rings ? lips[r - rings] : null;
    const t = lip ? 1 : r / (rings - 1);
    const [cy, cz, wy, wz] = spine(t, top);
    const size = Math.hypot(wy, wz); const uy = wy / size; const uz = wz / size;
    for (let i = 0; i <= AROUND; i++) {
      const angle = (i / AROUND) * Math.PI * 2; const c = Math.cos(angle); const s = Math.sin(angle);
      /* Second axis is the way of the spine turned over x: down at the toes, back at the ankle. */
      const vy = uz * s; const vz = -uy * s;
      let far = 0;
      for (let step = 0; step < 26; step++) far = Math.min(0.5, Math.max(0, far - leather(last, c * far, cy + vy * far, cz + vz * far) * 0.9));
      if (r === 0) far = 0;
      const near = far * (lip ? lip[2] : 1);
      const x = c * near; let y = cy + vy * near; const z = cz + vz * near;
      const gx = leather(last, x + e, y, z) - leather(last, x - e, y, z); const gy = leather(last, x, y + e, z) - leather(last, x, y - e, z); const gz = leather(last, x, y, z + e) - leather(last, x, y, z - e);
      /* The collar dips at the ankle bones and rises behind the tendon. */
      const front = Math.max(0, -s); const behind = Math.max(0, s);
      const line = last.side + (last.front - last.side) * front ** 1.6 + (last.back - last.side) * behind ** 1.8;
      if (t > 0.6) y += (line - top) * smooth(0.7, 1, t) + (lip ? lip[1] : 0);
      const inward = lip ? lip[0] * (r - rings + 1) / lips.length : 0;
      weaver.point(x, y, z, gx * (1 - inward * 1.6), gy + inward * (lip && lip[1] > 0 ? 0.004 : 0), gz * (1 - inward * 1.6), lip && r > rings ? PIECE.lining : PIECE.leather, t, i / AROUND);
    }
  }
  weaver.join(rings + lips.length, AROUND);
}

function sole(weaver: Weaver, last: Last): void {
  const around = 44; const middle = (HEEL_END + TIP_END) / 2; const half = (TIP_END - HEEL_END) / 2;
  const rim = (i: number): readonly [number, number] => {
    const a = (i / around) * Math.PI * 2; const share = (1 - Math.cos(a)) / 2; const s = Math.sin(a);
    return [Math.sign(s) * Math.abs(s) ** 0.62 * soleHalf(share, s > 0), middle - Math.cos(a) * half];
  };
  const row = (scale: number, height: (z: number) => number, piece: number, lean: number, along: number): void => {
    for (let i = 0; i <= around; i++) {
      const [x, z] = rim(i % around); const [x0, z0] = rim((i + around - 1) % around); const [x1, z1] = rim((i + 1) % around);
      const flat = Math.abs(lean) >= 2;
      const nx = flat ? 0 : -(z1 - z0); const nz = flat ? 0 : x1 - x0; const ny = flat ? Math.sign(lean) : lean * Math.hypot(nx, nz);
      const sign = -1;
      weaver.point(x * scale, height(z), middle + (z - middle) * (scale > 0.5 ? 1 - (1 - scale) * 0.34 : scale), nx * sign, ny, nz * sign, piece, along, i / around);
    }
  };
  const f = 1 + last.flare / 0.19;
  row(0.02, soleBottom, PIECE.under, -2, 0); row(0.6, soleBottom, PIECE.under, -2, 0.6); row(0.95, soleBottom, PIECE.under, -2, 1);
  weaver.join(3, around, true);
  const edge = 0.012;
  row(0.955, soleBottom, PIECE.sole, -0.7, 0);
  row(f, (z) => soleBottom(z) + edge * 1.6, PIECE.sole, -0.12, 0.16);
  row(f * 0.99, (z) => (soleBottom(z) + soleTop(last, z)) / 2, PIECE.sole, 0.02, 0.5);
  row(0.995, (z) => soleTop(last, z) - edge, PIECE.sole, 0.12, 0.9);
  row(0.965, (z) => soleTop(last, z), PIECE.sole, 1.1, 1);
  row(0.8, (z) => soleTop(last, z) + 0.002, PIECE.sole, 2, 1.1);
  weaver.join(6, around, true);
}

function tongue(weaver: Weaver, last: Last): void {
  const rows = 9; const around = 14;
  const top = last.front + last.tongue;
  for (let r = 0; r < rows; r++) {
    const s = r / (rows - 1); const y = 0.36 + (top - 0.36) * Math.min(1, s * 1.08);
    const z = 0.155 - 0.05 * smooth(0, 0.7, s) + 0.035 * smooth(0.55, 1, s) - 0.012;
    const wide = (0.088 + 0.012 * s) * (r === rows - 1 ? 0.02 : r === rows - 2 ? 0.86 : 1); const thick = 0.022 * (r === rows - 1 ? 0.02 : 1);
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2; const c = Math.cos(a); const d = Math.sin(a);
      const x = c * wide;
      weaver.point(x, y + (r === rows - 1 ? 0.004 : 0) - x * x * 1.4, z - x * x * 5 + d * thick, c * 0.5, r >= rows - 2 ? 0.7 : 0.05, d, PIECE.tongue, s, i / around);
    }
  }
  weaver.join(rows, around, true);
}

/** Both shoes of a pair in one mesh. The right one is the mirror picture, so its triangles turn the other way. */
export function shoeGeometry(name: ShoeName): BufferGeometry {
  const last = LASTS[name]; const weaver = new Weaver();
  upper(weaver, last); sole(weaver, last); tongue(weaver, last);
  const points = weaver.position.length / 3;
  const spot = new Float32Array(points * 8); const twice = (from: readonly number[]): Float32Array<ArrayBuffer> => { const out = new Float32Array(from.length * 2); out.set(from); out.set(from, from.length); return out; };
  spot.set(weaver.spot); spot.set(weaver.spot, points * 4);
  for (let i = points; i < points * 2; i++) spot[i * 4 + 3] = 1;
  const index: number[] = [...weaver.index];
  for (let i = 0; i < weaver.index.length; i += 3) index.push((weaver.index[i] as number) + points, (weaver.index[i + 2] as number) + points, (weaver.index[i + 1] as number) + points);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(twice(weaver.position), 3));
  geometry.setAttribute("normal", new BufferAttribute(twice(weaver.normal), 3));
  geometry.setAttribute("aSpot", new BufferAttribute(spot, 4));
  geometry.setIndex(new BufferAttribute(new Uint16Array(index), 1));
  return geometry;
}
