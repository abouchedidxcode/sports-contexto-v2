import {
  Camera,
  Color,
  DepthTexture,
  DoubleSide,
  GLSL3,
  LinearMipmapLinearFilter,
  Mesh,
  NoBlending,
  PlaneGeometry,
  RawShaderMaterial,
  Scene,
  Vector4,
  WebGLRenderTarget,
} from "three";
import type { CreateFigureFactory, Figure, FigurePicture, Paint, Rig, Vec3 } from "../contract/figure";
import type { Point } from "../contract/paper";
import { borderFor, boxFor, Scissors, type Box } from "./cut";
import { neckRadius } from "./jersey";
import { copyRig, openRig, type OpenRig } from "../moves/rig";
import { body } from "./body";
import { eras } from "./gear";
import { Loft } from "./loft";
import { lettering } from "./type";
import { quadVertex } from "./quad";
import { shadowVertex, shadowFragment, vertex, lighting, develop } from "./shaders";

function anchors(rig: Rig, box: Box): FigurePicture["anchors"] {
  const { at, bones } = rig;
  function pin(point: Vec3, base: Vec3, size: number): { at: Point; angle: number; size: number } {
    return {
      at: [(point[0] - box.left) / box.width, 1 - (point[1] - box.bottom) / box.height],
      angle: Math.atan2(point[0] - base[0], point[1] - base[1]),
      size: size / box.height,
    };
  }
  return {
    neck: pin(at.head, at.neck, neckRadius(bones) * 2),
    chest: pin(at.chest, at.waist, bones.shoulders),
    handL: pin(at.wristL, at.elbowL, bones.hand),
    handR: pin(at.wristR, at.elbowR, bones.hand),
    footL: pin(at.ankleL, at.kneeL, bones.foot),
    footR: pin(at.ankleR, at.kneeR, bones.foot),
  };
}

const sizes = { hero: [896, 1280], court: [320, 480], small: [160, 224] } as const;

export const createFigureFactory: CreateFigureFactory = ({ renderer }) => {
  const loft = new Loft(),
    scissors = new Scissors(),
    camera = new Camera();
  const bounds = new Vector4();
  const skin = new Color(),
    jersey = new Color(),
    trim = new Color(),
    piping = new Color(),
    saved = new Color();
  const map = new WebGLRenderTarget(512, 512, { depthTexture: new DepthTexture(512, 512) });
  const shadow = new Mesh(
    loft.geometry,
    new RawShaderMaterial({
      glslVersion: GLSL3,
      side: DoubleSide,
      blending: NoBlending,
      colorWrite: false,
      vertexShader: shadowVertex,
      fragmentShader: shadowFragment,
      uniforms: { box: { value: bounds } },
    }),
  );
  shadow.frustumCulled = false;
  const wear = new Vector4();
  const model = new Mesh(
    loft.geometry,
    new RawShaderMaterial({
      glslVersion: GLSL3,
      side: DoubleSide,
      blending: NoBlending,
      vertexShader: vertex,
      fragmentShader: lighting,
      uniforms: {
        wear: { value: wear },
        pinstripe: { value: false },
        typeMask: { value: null },
        shadowMap: { value: map.depthTexture },
        drape: { value: loft.drape },
        tension: { value: 0 },
        box: { value: bounds },
        skin: { value: skin },
        jersey: { value: jersey },
        trim: { value: trim },
        piping: { value: piping },
      },
    }),
  );
  const quad = new Mesh(
    new PlaneGeometry(2, 2),
    new RawShaderMaterial({
      glslVersion: GLSL3,
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      vertexShader: quadVertex,
      fragmentShader: develop,
      uniforms: { dye: { value: null }, raw: { value: null }, depths: { value: null }, lineSize: { value: [0, 0] } },
    }),
  );
  model.frustumCulled = quad.frustumCulled = false;
  const warm = new Scene().add(shadow, model, quad);
  const ready = renderer.compileAsync(warm, camera).then((): void => {
    warm.clear();
  });
  const negatives = new Map<string, WebGLRenderTarget>();
  const live = new Map<Figure, () => void>();

  function expose(box: Box, paint: Paint, negative: WebGLRenderTarget, output: WebGLRenderTarget, weight: number): void {
    const face = renderer.getActiveCubeFace(),
      level = renderer.getActiveMipmapLevel();
    const oldTarget = renderer.getRenderTarget(),
      auto = renderer.autoClear,
      alpha = renderer.getClearAlpha();
    renderer.getClearColor(saved);
    try {
      renderer.autoClear = false;
      renderer.setClearColor(0, 0);
      bounds.set(box.left, box.bottom, box.width, box.height);
      skin.setStyle(paint.skin ?? "#f4e9d0").convertLinearToSRGB();
      jersey.setStyle(paint.jersey).convertLinearToSRGB();
      trim.setStyle(paint.trim).convertLinearToSRGB();
      piping.setStyle(paint.piping).convertLinearToSRGB();
      model.material.uniforms.pinstripe!.value = paint.code === "ORL";
      model.material.uniforms.tension!.value = loft.tension;
      renderer.setRenderTarget(map);
      renderer.clear(false, true, false);
      renderer.render(shadow, camera);
      renderer.setRenderTarget(negative);
      renderer.clear();
      renderer.render(model, camera);
      const u = quad.material.uniforms;
      u.dye!.value = negative.textures[0];
      u.raw!.value = negative.textures[1];
      u.depths!.value = negative.depthTexture;
      u.lineSize!.value = [weight / box.width, weight / box.height];
      renderer.setRenderTarget(output);
      renderer.render(quad, camera);
    } finally {
      renderer.setRenderTarget(oldTarget, face, level);
      renderer.setClearColor(saved, alpha);
      renderer.autoClear = auto;
    }
  }

  return {
    ready,
    figure(look, bones, paint, detail = "court"): Figure {
      const [width, height] = sizes[detail];
      if (!negatives.has(detail))
        negatives.set(detail, new WebGLRenderTarget(width, height, { count: 2, depthTexture: new DepthTexture(width, height) }));
      const target = new WebGLRenderTarget(width, height, {
        count: 2,
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: LinearMipmapLinearFilter,
      });
      const type = lettering(paint);
      const last = openRig(undefined, bones);
      let printed = false;
      const figure: Figure = {
        look,
        bones,
        print(rig): FigurePicture {
          loft.detail = detail;
          body(loft, rig, look);
          wear.set(
            eras[look.cut],
            Number(look.gear.includes("legSleeves")),
            Number(look.gear.includes("kneePads")),
            Number(look.gear.includes("undershirt")),
          );
          const border = borderFor(bones.body + bones.head);
          const box = boxFor(loft, 2 * border);
          const shape = scissors.cut(loft, box, border);
          model.material.uniforms.typeMask!.value = type;
          expose(box, paint, negatives.get(detail)!, target, border * (detail === "hero" ? 0.135 : detail === "court" ? 0.164 : 0.19));
          // The moves solver is allowed to overwrite the same rig on its next step.
          // Save a private pose for context restoration, without per-frame allocations.
          if (last !== rig) copyRig(rig as OpenRig, last);
          printed = true;
          return {
            shape,
            width: box.width,
            height: box.height,
            origin: [-box.left / box.width, 1 + box.bottom / box.height],
            anchors: anchors(rig, box),
            flats: target.textures[0]!,
            ink: target.textures[1]!,
          };
        },
        dispose(): void {
          live.delete(figure);
          target.dispose();
          type.dispose();
        },
      };
      live.set(figure, (): void => {
        if (printed) figure.print(last);
      });
      return figure;
    },
    restore(): void {
      for (const rebuild of live.values()) rebuild();
    },
    dispose(): void {
      for (const figure of live.keys()) figure.dispose();
      for (const target of negatives.values()) target.dispose();
      map.dispose();
      shadow.material.dispose();
      loft.geometry.dispose();
      quad.geometry.dispose();
      model.material.dispose();
      quad.material.dispose();
    },
  };
};
