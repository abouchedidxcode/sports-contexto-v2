import { BufferAttribute, BufferGeometry, GLSL3, Mesh, NoBlending, OrthographicCamera, RawShaderMaterial, Scene, Sphere, SRGBColorSpace, Vector2, Vector3, Vector4, type Texture, type WebGLRenderer, type WebGLRenderTarget } from "three";
import { HEAD_HEIGHT, type Point, type Quality } from "../../contract";
import { COPY_VERTEX, plates } from "../press/copy";
import { tone } from "../press/dress";
import { FACE_FRAGMENT } from "./glsl";

/** What faces.json knows about a photo, in its pixels. */
export interface FacePhoto {
  photo: Texture;
  width: number;
  height: number;
  /** Middle of the lower end of the neck, y down. */
  throat: Point;
  /** Lean of the head, radians, clockwise. */
  tilt: number;
  /** Eyes to chin. */
  face: number;
  /** Typical skin, measured from the photo. Null when nobody could. */
  skin: string | null;
}

/** A photo as the two plates a body has. Give them to a piece as `flats` and `plate`, with the same `dots` as the body, and leave `photo` out. */
export interface FacePrint {
  readonly flats: Texture;
  /** Red: line. Green: shade. Blue: how far the throat has run out into the neck below it, 1 is gone. Alpha: the photo without its border. */
  readonly plate: Texture;
  /** How light this face is, 0 to 1. The kit exposes newsprint for it, so features read on dark and on light skin alike. */
  readonly typical: number;
  dispose(): void;
}

export interface FacePress {
  /** Once for each photo. Takes one small pass on the graphics card, the photo itself is not needed there any more afterwards. */
  print(face: FacePhoto): FacePrint;
  /** After a lost graphics context: exposes every photo in use again, on the same two textures. */
  restore(): void;
  dispose(): void;
}

/** Contour around a head in metres, like the one around a shoulder. */
const PEN = 0.0062;
/** For a face nobody measured. */
const ORDINARY = 0.45;
const SHARE: Record<Quality, number> = { high: 1, mid: 0.8, low: 0.66 };

export function createFacePress(renderer: WebGLRenderer, quality: Quality): FacePress {
  const uniforms = {
    uPhoto: { value: null as Texture | null }, uSize: { value: new Vector2() }, uPlates: { value: new Vector2() }, uLight: { value: 0 }, uSkin: { value: new Vector3() },
    uThroat: { value: new Vector4() }, uFace: { value: 1 }, uPen: { value: 4 },
  };
  const material = new RawShaderMaterial({ glslVersion: GLSL3, uniforms, vertexShader: COPY_VERTEX, fragmentShader: FACE_FRAGMENT, depthTest: false, depthWrite: false, blending: NoBlending });
  const triangle = new BufferGeometry();
  triangle.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2));
  triangle.boundingSphere = new Sphere(new Vector3(), 1e6);
  const mesh = new Mesh(triangle, material);
  mesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(mesh);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const open = new Map<WebGLRenderTarget, FacePhoto>();
  const measured = new Vector3();
  const typicalOf = (skin: string | null): number => { if (!skin) return ORDINARY; tone(skin, measured); return measured.x * 0.3 + measured.y * 0.55 + measured.z * 0.15; };

  const expose = (target: WebGLRenderTarget, { photo, width, height, throat, tilt, face, skin }: FacePhoto): void => {
    uniforms.uPhoto.value = photo;
    uniforms.uSize.value.set(width, height);
    uniforms.uPlates.value.set(target.width, target.height);
    uniforms.uLight.value = photo.colorSpace === SRGBColorSpace ? 1 : 0;
    if (skin) tone(skin, uniforms.uSkin.value); else uniforms.uSkin.value.set(-1, 0, 0);
    uniforms.uThroat.value.set(throat[0], height - throat[1], Math.sin(tilt), Math.cos(tilt));
    uniforms.uFace.value = face;
    uniforms.uPen.value = (PEN * face * 2) / HEAD_HEIGHT;
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(before);
    uniforms.uPhoto.value = null;
    /* Only its copy on the card goes. three.js sends it again by itself when somebody needs it. */
    photo.dispose();
  };

  return {
    print(face) {
      const share = SHARE[quality];
      const target = plates({ width: Math.round(face.width * share), height: Math.round(face.height * share) });
      open.set(target, face);
      expose(target, face);
      const [flats, plate] = target.textures as [Texture, Texture];
      return { flats, plate, typical: typicalOf(face.skin), dispose: () => { if (open.delete(target)) target.dispose(); } };
    },
    restore() { for (const [target, face] of open) expose(target, face); },
    dispose() { for (const target of open.keys()) target.dispose(); open.clear(); material.dispose(); triangle.dispose(); },
  };
}
