import { Group } from "three";
import type { CutShape, Piece, Point, Tear, TearOptions } from "../../contract/paper";
import type { PressRoom } from "../piece";
import { createPiece } from "../piece";
import { seeded, wander } from "../seed";

const ease = (value: number): number => { const t = Math.min(1, Math.max(0, value)); return t * t * (3 - 2 * t); };

/** Keep the part of a ring on the left of a ragged line from `from` to `to`. */
function keepSide(ring: readonly Point[], side: (point: Point) => number): Point[] {
  const kept: Point[] = [];
  ring.forEach((point, index) => {
    const next = ring[(index + 1) % ring.length] as Point;
    const a = side(point);
    const b = side(next);
    if (a >= 0) kept.push(point);
    if ((a >= 0) !== (b >= 0)) { const share = a / (a - b); kept.push([point[0] + (next[0] - point[0]) * share, point[1] + (next[1] - point[1]) * share]); }
  });
  return kept;
}

/** First version: ragged vertical strips that peel away from the point of impact. */
export function createTear(room: PressRoom, options: TearOptions): Tear {
  const object = new Group();
  const count = Math.max(2, options.strips ?? 6);
  const seed = Math.floor(room.random() * 1e9);
  const random = seeded(seed);
  const edges = Array.from({ length: count + 1 }, (_, i) => ({ at: i / count, noise: wander(random() * 1e9) }));
  const lineAt = (index: number, y: number): number => { const edge = edges[index] as { at: number; noise: (at: number) => number }; return index === 0 ? -1 : index === count ? 2 : edge.at + edge.noise(y * 9) * 0.05 + edge.noise(y * 41 + 90) * 0.012; };
  const strips: { piece: Piece; late: number; way: number; lean: number }[] = [];
  const dense: Point[] = options.shape.outline.flatMap((point, index, all): Point[] => {
    const next = all[(index + 1) % all.length] as Point;
    const steps = Math.max(1, Math.ceil(Math.hypot(next[0] - point[0], next[1] - point[1]) / 0.03));
    return Array.from({ length: steps }, (_, i): Point => [point[0] + ((next[0] - point[0]) * i) / steps, point[1] + ((next[1] - point[1]) * i) / steps]);
  });
  for (let i = 0; i < count; i++) {
    const left = keepSide(dense, ([x, y]) => x - lineAt(i, y));
    const outline = keepSide(left, ([x, y]) => lineAt(i + 1, y) - x);
    if (outline.length < 3) continue;
    const shape: CutShape = { aspect: options.shape.aspect, outline };
    const piece = createPiece(room, { shape, height: options.height, origin: options.origin, thickness: 0.006, flex: 6, back: "news", print: { stock: options.stock ?? "black", paper: options.paper, blackout: options.paper ? 0 : 1 } });
    object.add(piece.object);
    const middle = (i + 0.5) / count;
    strips.push({ piece, late: Math.abs(middle - options.from[0]), way: Math.sign(middle - options.from[0]) || 1, lean: random() - 0.5 });
  }
  const height = options.height;
  return {
    object,
    progress(amount) {
      for (const { piece, late, way, lean } of strips) {
        const share = ease((amount - late * 0.35) / 0.65);
        piece.bend(-share * 1.6, share * way * 2.2, lean * share);
        const reach = options.manner === "hit" ? 1.5 : 0.7;
        piece.object.position.set(way * share * share * height * 0.7 * reach, (share - share * share * 1.9) * height * 0.5 * reach, share * height * 0.45);
        piece.object.rotation.z = -way * share * 1.1 + lean * share;
        piece.object.visible = share < 0.999;
      }
    },
    dispose() { for (const { piece } of strips) piece.dispose(); object.removeFromParent(); },
  };
}
