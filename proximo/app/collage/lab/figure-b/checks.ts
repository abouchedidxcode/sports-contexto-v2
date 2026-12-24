import { Color, WebGLRenderTarget, type WebGLRenderer } from "three";
import { GARMENTS, type FigureFactory, type FigurePicture } from "@/collage/contract/figure";
import type { Head } from "@/collage/cast/heads";
import { skinFor } from "@/collage/cast/skin";
import { TUNING } from "@/collage/cast/tuning";
import { PhotoPress } from "@/collage/figure-b/photo";
import { createMoves, girthOf } from "@/collage/moves";
import { model } from "./models";

function read(renderer: WebGLRenderer, pic: Pick<FigurePicture, "ink">, index: number): Uint8Array {
  const target = pic.ink.renderTarget;
  if (!(target instanceof WebGLRenderTarget)) throw new Error("No backing store");
  const { width, height } = target;
  const pixels = new Uint8Array(width * height * 4);
  renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels, 0, index);
  return pixels;
}

async function loseContext(renderer: WebGLRenderer): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Context did not return within 8 seconds")), 8000);
    renderer.domElement.addEventListener(
      "webglcontextlost",
      () => {
        setTimeout(() => renderer.forceContextRestore(), 50);
      },
      { once: true },
    );
    renderer.domElement.addEventListener(
      "webglcontextrestored",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
    renderer.forceContextLoss();
  });
}

interface Result {
  pixelsByGarment: Record<string, number>;
  identicalBytes: number;
  identicalPhotoBytes: number;
  printed: number;
}

/** Exercise actual MRT textures in the browser, including a solver that reuses its rig. */
export async function checks(renderer: WebGLRenderer, factory: FigureFactory, head: Head): Promise<Result> {
  const moves = createMoves(),
    { look, paint } = await model("michael-jordan");
  const bones = moves.bonesFor(look),
    dunk = moves.move("dunk");
  if (!head.photo) throw new Error("Missing test photograph");
  paint.skin = skinFor(head.skin, "colour");
  girthOf(bones).neck = head.neck * 0.5 * TUNING.neckWide;
  const rig = dunk.pose(14, bones);
  const figures = (["small", "court", "hero"] as const).map((detail) => factory.figure(look, bones, paint, detail));
  const saved = new WebGLRenderTarget(28, 61);
  renderer.setRenderTarget(saved);
  renderer.setClearColor(0x6e2c17, 0.56);
  const pictures = figures.map((figure) => figure.print(rig));
  const film = new PhotoPress(),
    hero = pictures[2]!,
    angle = hero.anchors.neck.angle;
  const print = film.expose(
    renderer,
    head.photo,
    {
      x: rig.at.neck[0] + Math.sin(angle) * TUNING.throat,
      y: rig.at.neck[1] + Math.cos(angle) * TUNING.throat,
      angle: head.tilt - angle,
      pin: head.pin,
      neck: head.neck,
      height: head.height,
    },
    hero,
    false,
  );
  if (
    renderer.getRenderTarget() !== saved ||
    renderer.getClearColor(new Color()).getHex() !== 0x6e2c17 ||
    renderer.getClearAlpha() !== 0.56 ||
    !renderer.autoClear
  )
    throw new Error("Render state leaked");
  renderer.setRenderTarget(null);
  saved.dispose();
  const histogram: Record<string, number> = {};
  function take(pic: Pick<FigurePicture, "ink">): Uint8Array[] {
    return [read(renderer, pic, 0), read(renderer, pic, 1)];
  }
  const before = pictures.map(take);
  const original = take({ ink: print.plate });
  const allowed = new Set<number>(Object.values(GARMENTS));
  for (const [colour, ink] of before) {
    const bins = new Set<number>();
    for (let i = 0; i < ink!.length; i += 4) {
      const code = ink![i + 2]!;
      if (!allowed.has(code)) throw new Error("Blended garment channel " + code);
      if (!ink![i + 3] && code) throw new Error("Ink outside of silhouette");
      if (code && colour![i + 3] !== 0) throw new Error("Garment marked as bare skin");
      if (!ink![i + 3]) continue;
      bins.add(code);
      histogram[code] = (histogram[code] ?? 0) + 1;
    }
    if (bins.size !== allowed.size) throw new Error("Missing one or more garments");
  }
  // Mutate the original rig after the photograph. A lost context must reprint
  // the previous picture, even after the solver has started a different move.
  moves.move("stance").pose(4, bones, rig);
  await loseContext(renderer);
  factory.restore();
  film.restore(renderer);
  let identicalPhotoBytes = 0;
  take({ ink: print.plate }).forEach((bytes, i) => {
    if (!bytes.some(Boolean) || !bytes.every((b, j) => b === original[i]![j])) throw new Error("Lost photograph during restoration");
    identicalPhotoBytes += bytes.length;
  });
  film.dispose();
  let identicalBytes = 0;
  pictures.forEach((pic, i) => {
    const after = take(pic);
    after.forEach((bytes, k) => {
      if (!bytes.every((b, j) => b === before[i]![k]![j])) throw new Error("Lost pose during restoration");
      identicalBytes += bytes.length;
    });
  });
  figures.forEach((figure) => figure.dispose());
  return { pixelsByGarment: histogram, identicalBytes, identicalPhotoBytes, printed: pictures.length };
}
