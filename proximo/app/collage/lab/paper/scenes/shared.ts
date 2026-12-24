import { Group } from "three";
import type { Object3D } from "three";
import type { CutShape, Piece, Point, TearPart } from "@/collage/contract";
import type { Bench } from "../bench";
import { mannequin, POSES } from "../mannequin";
import type { Colours } from "../mannequin";
import { traceCut } from "../trace";

export interface Actor { root: Object3D; body: Piece; head: Piece | null; shape: CutShape; height: number; origin: Point; /** Everything black paper can lie on. */ cover: TearPart[]; news(share: number): void }

const cuts = new Map<string, CutShape>();

/** Cut around a transparent photo in the browser. The game gets these outlines ready made. */
async function photoShape(path: string): Promise<CutShape | null> {
  const kept = cuts.get(path);
  if (kept) return kept;
  const picture = new Image();
  picture.src = `/collage/${path}`;
  try { await picture.decode(); } catch { return null; }
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [picture.naturalWidth, picture.naturalHeight];
  const pen = canvas.getContext("2d");
  if (!pen) return null;
  pen.drawImage(picture, 0, 0);
  const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < data.length; i += 4) data[i] = data[i + 3] ?? 0;
  const shape = { aspect: canvas.width / canvas.height, outline: traceCut(data, canvas.width, canvas.height, canvas.height * 0.035) };
  cuts.set(path, shape);
  return shape;
}

export const FACES = ["al-horford", "aaron-gordon", "alex-caruso", "al-jefferson", "alex-antetokounmpo", "adrian-dantley"] as const;

/** A lab figure with a photo head, standing with its feet at the origin. */
export async function actor(bench: Bench, pose: keyof typeof POSES, colours: Colours, face: string | null, news: number, bulk = 1): Promise<Actor> {
  const made = mannequin(POSES[pose], colours, bulk);
  const shape: CutShape = { aspect: made.width / made.height, outline: made.outline };
  const root = new Group();
  const body = bench.paper.piece({ shape, height: made.height, origin: made.origin, flex: 6, print: { flats: made.flats, plate: made.plate, news } });
  root.add(body.object);
  let head: Piece | null = null;
  const cover: TearPart[] = [{ shape, height: made.height, origin: made.origin, mask: made.plate }];
  if (face) {
    const path = `faces/${face}.webp`;
    const [cut, photo] = await Promise.all([photoShape(path), bench.texture(path, true)]);
    if (cut && photo) {
      const size = 0.72;
      head = bench.paper.piece({ shape: cut, height: size, origin: [0.5, 0.9], print: { photo, news } });
      head.object.position.set((made.neck[0] - made.origin[0]) * made.width, (made.origin[1] - made.neck[1]) * made.height, 0.04);
      root.add(head.object);
      cover.push({ shape: cut, height: size, origin: [0.5, 0.9], mask: photo, at: [head.object.position.x, head.object.position.y], depth: head.object.position.z });
    }
  }
  bench.scene.add(root);
  return { root, body, head, shape, height: made.height, origin: made.origin, cover, news(share) { body.print({ news: share }); head?.print({ news: share }); } };
}
