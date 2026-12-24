/** A square of numbers whose edges meet, so everything drawn on it repeats without a seam. */
export class Field {
  readonly data: Float32Array;
  /** Sides are powers of two, which makes going around the seam cheap. */
  private readonly mask: number;
  constructor(readonly size: number, fill = 0) {
    if (size & (size - 1)) throw new Error("a field needs a side that is a power of two");
    this.mask = size - 1;
    this.data = new Float32Array(size * size).fill(fill);
  }

  wrap(at: number): number { return at & this.mask; }
  get(x: number, y: number): number { return this.data[this.wrap(y) * this.size + this.wrap(x)] as number; }
  copy(): Field { const out = new Field(this.size); out.data.set(this.data); return out; }
  map(change: (value: number, i: number) => number): this { for (let i = 0; i < this.data.length; i++) this.data[i] = change(this.data[i] as number, i); return this; }
  each(visit: (x: number, y: number, i: number) => void): void { for (let y = 0, i = 0; y < this.size; y++) for (let x = 0; x < this.size; x++, i++) visit(x, y, i); }

  mean(): number { let sum = 0; for (const value of this.data) sum += value; return sum / this.data.length; }
  spread(): number { const mean = this.mean(); let sum = 0; for (const value of this.data) sum += (value - mean) ** 2; return Math.sqrt(sum / this.data.length); }
  /** Average 0, standard deviation 1. */
  normal(): this { const mean = this.mean(); const spread = this.spread() || 1; return this.map((value) => (value - mean) / spread); }

  /** Gaussian blur around the seam. Exact for small radii, where boxes would blur far too much, three boxes for large ones. */
  blur(radius: number): Field {
    if (radius < 0.15) return this.copy();
    const { size } = this;
    const reach = Math.ceil(radius * 3);
    const bell = Float32Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * radius * radius)));
    const total = bell.reduce((sum, value) => sum + value, 0);
    const box = Math.max(1, Math.round((Math.sqrt((12 * radius * radius) / 3 + 1) - 1) / 2));
    const line = new Float32Array(size);
    const exact = (data: Float32Array, start: number, step: number): void => {
      for (let i = 0; i < size; i++) {
        let sum = 0;
        for (let k = -reach; k <= reach; k++) sum += (line[this.wrap(i + k)] as number) * (bell[k + reach] as number);
        data[start + i * step] = sum / total;
      }
    };
    const boxed = (data: Float32Array, start: number, step: number): void => {
      let sum = 0;
      for (let i = -box; i <= box; i++) sum += line[this.wrap(i)] as number;
      for (let i = 0; i < size; i++) {
        data[start + i * step] = sum / (box * 2 + 1);
        sum += (line[this.wrap(i + box + 1)] as number) - (line[this.wrap(i - box)] as number);
      }
    };
    const out = this.copy();
    const isSmall = radius < 2.6;
    for (let pass = 0; pass < (isSmall ? 1 : 3); pass++) for (const across of [true, false]) {
      const step = across ? 1 : size;
      for (let row = 0; row < size; row++) {
        const start = across ? row * size : row;
        for (let i = 0; i < size; i++) line[i] = out.data[start + i * step] as number;
        (isSmall ? exact : boxed)(out.data, start, step);
      }
    }
    return out;
  }

  /** Half the size, four numbers into one. */
  half(): Field {
    const out = new Field(this.size / 2);
    out.each((x, y, i) => { out.data[i] = (this.get(x * 2, y * 2) + this.get(x * 2 + 1, y * 2) + this.get(x * 2, y * 2 + 1) + this.get(x * 2 + 1, y * 2 + 1)) / 4; });
    return out;
  }
}

/** Clouds of noise that repeat with the field. `cells` is the number of bumps across at the coarsest level. */
export function clouds(size: number, cells: number, levels: number, random: () => number, fade = 0.5): Field {
  const out = new Field(size);
  let weight = 1;
  for (let level = 0; level < levels; level++) {
    const count = Math.round(cells) * 2 ** level;
    if (count > size) break;
    const grid = Float32Array.from({ length: count * count }, () => random() * 2 - 1);
    const scale = count / size;
    out.each((x, y, i) => {
      const gx = x * scale; const gy = y * scale;
      const cx = Math.floor(gx); const cy = Math.floor(gy);
      const sx = gx - cx; const sy = gy - cy;
      const ex = sx * sx * (3 - 2 * sx); const ey = sy * sy * (3 - 2 * sy);
      const at = (dx: number, dy: number): number => grid[((cy + dy) % count) * count + ((cx + dx) % count)] as number;
      out.data[i] = (out.data[i] as number) + weight * ((at(0, 0) * (1 - ex) + at(1, 0) * ex) * (1 - ey) + (at(0, 1) * (1 - ex) + at(1, 1) * ex) * ey);
    });
    weight *= fade;
  }
  return out;
}

export interface FibreSpec {
  /** Length and width in pixels. */
  length: readonly [number, number];
  width: readonly [number, number];
  /** How thick it lies, in units of height. */
  thick: readonly [number, number];
  /** How much it curls over its length, in radians. */
  curl: number;
  /** Preferred direction in radians and how strongly fibres keep to it, 0 to 1. */
  grain: number;
  order: number;
  /** Tone of the fibre, 0 is neutral. */
  tone: () => number;
}

/** Lays fibres one on top of the other. Each rests on what is already there, so they really cross over and under. */
export function layFibres(height: Field, tone: Field, count: number, spec: FibreSpec, random: () => number, where?: Field): void {
  const { size } = height;
  const pick = ([low, high]: readonly [number, number]): number => low + random() * (high - low);
  for (let n = 0; n < count; n++) {
    let x = random() * size;
    let y = random() * size;
    if (where && random() > (where.data[Math.floor(y) * size + Math.floor(x)] as number)) continue;
    const long = pick(spec.length) * (0.55 + random() * random() * 1.3);
    const wide = pick(spec.width) / 2;
    const thick = pick(spec.thick);
    const shade = spec.tone();
    let angle = random() * Math.PI * 2;
    if (random() < spec.order) angle = spec.grain + (random() - 0.5) * 0.9;
    const bendA = (random() - 0.5) * spec.curl; const bendB = (random() - 0.5) * spec.curl; const turnAt = 0.25 + random() * 0.5;
    const step = 1.5;
    const steps = Math.max(2, Math.round(long / step));
    let rest = height.get(Math.floor(x), Math.floor(y));
    for (let i = 0; i < steps; i++) {
      const share = i / steps;
      angle += ((share < turnAt ? bendA : bendB) * 2) / steps;
      const nx = x + Math.cos(angle) * step; const ny = y + Math.sin(angle) * step;
      const below = height.get(Math.floor(nx), Math.floor(ny));
      // A fibre is stiff: it bridges hollows and climbs over others gradually.
      rest += (below - rest) * (below > rest ? 0.42 : 0.16);
      const end = Math.min(1, (share * steps) / 3, ((1 - share) * steps) / 3);
      const reach = Math.ceil(wide + 1);
      const dx = nx - x; const dy = ny - y; const dd = dx * dx + dy * dy;
      for (let py = Math.floor(Math.min(y, ny)) - reach; py <= Math.floor(Math.max(y, ny)) + reach; py++) {
        for (let px = Math.floor(Math.min(x, nx)) - reach; px <= Math.floor(Math.max(x, nx)) + reach; px++) {
          const t = Math.max(0, Math.min(1, ((px - x) * dx + (py - y) * dy) / dd));
          const ox = px - x - dx * t; const oy = py - y - dy * t;
          const away = Math.sqrt(ox * ox + oy * oy);
          if (away >= wide + 0.5) continue;
          const cover = Math.min(1, wide + 0.5 - away) * (0.35 + 0.65 * end);
          const at = height.wrap(py) * size + height.wrap(px);
          const round = Math.sqrt(Math.max(0, 1 - (away / (wide + 0.5)) ** 2));
          const top = rest + thick * round;
          const now = height.data[at] as number;
          if (top <= now) continue;
          height.data[at] = now + (top - now) * cover;
          tone.data[at] = (tone.data[at] as number) * (1 - cover) + shade * cover;
        }
      }
      x = nx; y = ny;
    }
  }
}

/** Light from the upper left over the relief: above 0 faces the light. */
export function relight(height: Field): Field {
  const out = new Field(height.size);
  out.each((x, y, i) => {
    const across = (height.get(x + 1, y) - height.get(x - 1, y)) / 2;
    const down = (height.get(x, y + 1) - height.get(x, y - 1)) / 2;
    out.data[i] = 0.62 * across + 0.78 * down;
  });
  return out;
}

/** Value noise with its own cell size in both directions, for grain that is much longer than wide. */
export function streaks(salt: number, wide: number, long: number): (x: number, y: number) => number {
  const at = (cx: number, cy: number): number => {
    let hash = Math.imul(cx, 0x1f123bb5) ^ Math.imul(cy, 0x27d4eb2d) ^ salt;
    hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b);
    hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
    return ((hash ^ (hash >>> 16)) >>> 0) / 2147483648 - 1;
  };
  return (x, y) => {
    const gx = x / wide; const gy = y / long;
    const cx = Math.floor(gx); const cy = Math.floor(gy);
    const sx = gx - cx; const sy = gy - cy;
    const ex = sx * sx * (3 - 2 * sx); const ey = sy * sy * (3 - 2 * sy);
    return (at(cx, cy) * (1 - ex) + at(cx + 1, cy) * ex) * (1 - ey) + (at(cx, cy + 1) * (1 - ex) + at(cx + 1, cy + 1) * ex) * ey;
  };
}
