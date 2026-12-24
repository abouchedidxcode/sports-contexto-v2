import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import type { PaperKit, Piece } from "../contract";

const plain = (width: number, height: number, tint: string): Piece => {
  const geometry = new PlaneGeometry(width, height).translate(0, height / 2, 0);
  const material = new MeshBasicMaterial({ color: tint });
  return { object: new Mesh(geometry, material), width, height, print: (next) => { if (next.paper) material.color.set(next.paper); }, bend: () => undefined, dispose: () => { geometry.dispose(); material.dispose(); } };
};

/** Placeholder until the paper stream lands: flat coloured cards in the right sizes. */
export const createPaperKit = (): PaperKit => ({
  piece: (options) => plain(options.width ?? options.height * (options.shape?.aspect ?? 1), options.height, options.print?.paper ?? "#f4e9d0"),
  tear: () => ({ object: new Group(), progress: () => undefined, dispose: () => undefined }),
  tape: (length, options) => plain(length, options?.width ?? 0.2, options?.tint ?? "#e6d9b0"),
  tag: (_text, options) => plain((options?.height ?? 0.4) * 2, options?.height ?? 0.4, options?.tint ?? "#f4e9d0"),
  rewrite: () => undefined,
  letters: (word, options) => {
    const object = new Group();
    const letters = [...word].map((_, i) => { const letter = plain(options.size * 0.7, options.size, options.palette.spot1); letter.object.position.x = (i - (word.length - 1) / 2) * options.size * 0.8; object.add(letter.object); return letter; });
    return { object, letters };
  },
  jerseyText: () => new CanvasTexture(document.createElement("canvas")),
  burst: () => undefined,
  update: () => undefined,
  dispose: () => undefined,
});
