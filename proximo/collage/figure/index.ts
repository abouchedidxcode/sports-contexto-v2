import { Camera, Color, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, NoBlending, NoColorSpace, PlaneGeometry, RawShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget } from "three";
import type { CreateFigureFactory, Figure, FigurePicture, Paint, Point, Rig, Vec3 } from "../contract";
import { girthOf } from "../moves/bones";
import { Cones, flesh, JERSEY, MOST, SHOE, SHORTS, SKIN, SOCK, SOLE, TRIM } from "./cones";
import { boxOf, snip, type Box } from "./cut";
import { BODY, PRINT, QUAD } from "./shaders";

/** Cream paper left around the figure, in metres. */
const BORDER = 0.07;
const SIZE = { hero: 1024, court: 512, small: 224 } as const;
/** Ink line in metres. */
const LINE = 0.0125;

function anchorsOf(rig: Rig, box: Box): FigurePicture["anchors"] {
  const { at, bones } = rig;
  const g = girthOf(bones);
  const pin = (point: Vec3, base: Vec3, long: number): { at: Point; angle: number; size: number } => ({
    at: [(point[0] - box.left) / box.width, 1 - (point[1] - box.bottom) / box.height], angle: Math.atan2(point[0] - base[0], point[1] - base[1]), size: long / box.height,
  });
  const middle = (one: Vec3, two: Vec3): Vec3 => [(one[0] + two[0]) / 2, (one[1] + two[1]) / 2, (one[2] + two[2]) / 2];
  return {
    neck: pin(at.head, at.neck, g.neck * 2), chest: pin(middle(at.chest, at.neck), at.chest, g.chestWide * 2),
    handL: pin(at.wristL, at.elbowL, bones.hand), handR: pin(at.wristR, at.elbowR, bones.hand), footL: pin(at.ankleL, at.kneeL, bones.foot), footR: pin(at.ankleR, at.kneeR, bones.foot),
  };
}

/** The plain mannequin. It stands in until the figure contest is decided and shows every rig exactly as the solver made it. */
export const createFigureFactory: CreateFigureFactory = ({ renderer }) => {
  const cones = new Cones();
  const camera = new Camera();
  const box4 = new Vector4();
  const tones = Array.from({ length: 8 }, () => new Vector3());
  const body = new RawShaderMaterial({
    glslVersion: GLSL3, vertexShader: QUAD, fragmentShader: BODY, blending: NoBlending, depthTest: false, depthWrite: false,
    uniforms: { uBox: { value: box4 }, uFrom: { value: cones.from }, uTo: { value: cones.to }, uKind: { value: cones.kind }, uCount: { value: 0 } },
  });
  const print = new RawShaderMaterial({
    glslVersion: GLSL3, vertexShader: QUAD, fragmentShader: PRINT, blending: NoBlending, depthTest: false, depthWrite: false,
    uniforms: { uBody: { value: null }, uLine: { value: new Vector2() }, uTone: { value: tones } },
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), body);
  quad.frustumCulled = false;
  const sheets = new Map<number, WebGLRenderTarget>();
  const live = new Map<Figure, { target: WebGLRenderTarget; last: (() => void) | null }>();
  const colour = new Color();
  const tone = (part: number, value: string): void => { colour.setStyle(value, NoColorSpace); (tones[part] as Vector3).set(colour.r, colour.g, colour.b); };

  const sheetOf = (size: number): WebGLRenderTarget => {
    let sheet = sheets.get(size);
    if (!sheet) { sheet = new WebGLRenderTarget(size, size, { depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter }); sheets.set(size, sheet); }
    return sheet;
  };

  const develop = (box: Box, paint: Paint, target: WebGLRenderTarget, size: number): void => {
    const [before, auto] = [renderer.getRenderTarget(), renderer.autoClear];
    renderer.autoClear = false;
    box4.set(box.left, box.bottom, box.width, box.height);
    (body.uniforms.uCount as { value: number }).value = Math.min(cones.count, MOST);
    tone(0, paint.jersey); tone(SKIN, paint.skin ?? "#e8dcc0"); tone(JERSEY, paint.jersey); tone(SHORTS, paint.jersey); tone(TRIM, paint.trim); tone(SHOE, "#f6f0e2"); tone(SOLE, paint.trim); tone(SOCK, "#f6f0e2");
    const sheet = sheetOf(size);
    quad.material = body;
    renderer.setRenderTarget(sheet);
    renderer.render(quad, camera);
    (print.uniforms.uBody as { value: unknown }).value = sheet.texture;
    (print.uniforms.uLine as { value: Vector2 }).value.set(LINE / box.width, LINE / box.height);
    quad.material = print;
    renderer.setRenderTarget(target);
    renderer.render(quad, camera);
    renderer.setRenderTarget(before);
    renderer.autoClear = auto;
  };

  return {
    ready: Promise.resolve(),
    figure(look, bones, paint, detail = "court") {
      const size = SIZE[detail];
      const target = new WebGLRenderTarget(size, size, { count: 2, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
      const [flats, ink] = target.textures;
      if (!flats || !ink) throw new Error("two plates are needed to print a figure");
      const kept: { target: WebGLRenderTarget; last: (() => void) | null } = { target, last: null };
      const figure: Figure = {
        look, bones,
        print(rig) {
          flesh(cones, rig, look.cut);
          const box = boxOf(cones, BORDER * 1.25);
          const shape = snip(cones, box, BORDER);
          develop(box, paint, target, size);
          kept.last = () => { flesh(cones, rig, look.cut); develop(box, paint, target, size); };
          return { shape, width: box.width, height: box.height, origin: [-box.left / box.width, 1 + box.bottom / box.height], flats, ink, anchors: anchorsOf(rig, box) };
        },
        dispose() { target.dispose(); live.delete(figure); },
      };
      live.set(figure, kept);
      return figure;
    },
    restore() { for (const { last } of live.values()) last?.(); },
    dispose() {
      for (const { target } of live.values()) target.dispose();
      live.clear();
      for (const sheet of sheets.values()) sheet.dispose();
      sheets.clear();
      body.dispose(); print.dispose(); quad.geometry.dispose();
    },
  };
};
