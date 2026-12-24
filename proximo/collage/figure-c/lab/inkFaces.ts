import type { IUniform, Mesh, ShaderMaterial, Texture } from "three";
import type { Piece, PieceOptions, Print, StageContext } from "../../contract";
import { createFacePress, type FacePrint } from "../face";

/** The start of a line of faces.json: width, height, neck x and y, neck width, eyes to chin, lean in degrees, skin. */
type Row = readonly [number, number, number, number, number, number, number, string | null];

/** What the paper kit is asked to do for a portrait: run the throat out in dots of nothing, and expose newsprint for this face, as crisp as photos are at any size. */
const ASKED = [
  ["uniform float uHold;", "uniform float uPortrait;\nuniform float uHold;"],
  ["vec3 n = normalize(vNormalW);", `
  if (uPortrait > 0.0) {
    float gone = texture2D(uPlate, vUv).b;
    vec2 grid = vec2(vPaper.x + vPaper.y, vPaper.y - vPaper.x) * (4.4428829 / uPress.x);
    if (gone > 0.01 && 0.5 * (cos(grid.x) + cos(grid.y)) < gone * 2.1 - 1.05) discard;
  }
  vec3 n = normalize(vNormalW);`],
  ["float newsShade = press(light * (1.0 - 0.66 * plate.g), light);", `
      if (uPortrait > 0.0) light += light - pkLuma(texture2D(uFlats, vUv + slip, 3.0).rgb);
      float newsShade = press(light * (1.0 - 0.66 * plate.g), uPortrait > 0.0 ? uPortrait : light);`],
] as const;
/** Share of plain grey that stays between the dots of a portrait. */
const HOLD = 0.35;

/** Lab only. Exposes every photo with the face press on its way to the paper kit, so the real cast can be seen with its new heads before it calls the press itself. */
export async function inkFaces(context: StageContext): Promise<void> {
  const index = await context.assets.json<{ items: Record<string, Row> }>("faces/faces.json");
  const press = createFacePress(context.renderer, context.quality);
  const prints = new Map<Texture, FacePrint>();
  const exposed = (photo: Texture): FacePrint | null => {
    const known = prints.get(photo);
    const row = index?.items[/^faces\/(.+)\.webp/.exec(photo.name)?.[1] ?? ""];
    if (known || !row) return known ?? null;
    const [width, height, neckX, neckY, , face, tilt, skin] = row;
    const print = press.print({ photo, width, height, throat: [neckX, neckY], tilt: (tilt * Math.PI) / 180, face, skin });
    prints.set(photo, print);
    return print;
  };
  const swap = (next: Partial<Print>): Partial<Print> => {
    const print = next.photo ? exposed(next.photo) : null;
    return print ? { ...next, photo: null, flats: print.flats, plate: print.plate } : next;
  };
  const paper = context.paper as { piece: (options: PieceOptions) => Piece };
  const cut = paper.piece.bind(context.paper);
  paper.piece = (options) => {
    const head = options.print !== undefined && "photo" in options.print;
    const piece = cut(options.print ? { ...options, print: swap(options.print) } : options);
    if (!head) return piece;
    const material = (piece.object as Mesh).material as ShaderMaterial;
    const portrait = { value: 0 };
    material.uniforms.uPortrait = portrait;
    for (const [from, to] of ASKED) material.fragmentShader = material.fragmentShader.replace(from, to);
    const expose = (next: Partial<Print>): void => {
      const known = next.photo ? prints.get(next.photo) : null;
      if (known) { portrait.value = known.typical; (material.uniforms.uHold as IUniform<number>).value = HOLD; }
    };
    expose(options.print ?? {});
    const print = piece.print.bind(piece);
    piece.print = (next) => { print(swap(next)); expose(next); };
    return piece;
  };
}
