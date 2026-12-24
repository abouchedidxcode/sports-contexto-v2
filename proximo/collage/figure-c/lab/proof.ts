import {
  BufferAttribute, BufferGeometry, Color, LinearFilter, LinearMipmapLinearFilter, Matrix3, Matrix4, Mesh, NoBlending, NoColorSpace, NormalBlending, OrthographicCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial,
  ShapeUtils, TextureLoader, Vector2, Vector3, Vector4, WebGLRenderTarget, type Camera, type IUniform, type Texture, type WebGLRenderer,
} from "three";
import { HEAD_HEIGHT, type CutShape, type FigurePicture, type Quat, type Side } from "../../contract";
import { BALL_FRAGMENT, HEAD_FRAGMENT, PLAIN_FRAGMENT, PROOF_FRAGMENT, PROOF_VERTEX } from "./proofGlsl";

/** One line of faces.json: width, height, neck x, neck y, neck width, eyes to chin, tilt in degrees, skin, outline. */
export type Face = readonly [number, number, number, number, number, number, number, string, string];
const EYES_TO_CHIN = HEAD_HEIGHT / 2;
/** From the chin down to where the photo's neck is pinned. */
const THROAT = EYES_TO_CHIN * 0.3;

/** The bench's own printing table: lays cut-outs, heads and balls on black paper, in metres. */
export class Proof {
  readonly scene = new Scene();
  private depth = 0;
  /** How far towards the viewer the next pieces stand. */
  z = 0;
  private readonly loader = new TextureLoader();
  constructor(private readonly pitch = 0.026) {}

  private put(geometry: BufferGeometry, fragmentShader: string, uniforms: Record<string, IUniform>, x: number, y: number, blend = false): Mesh {
    const material = new ShaderMaterial({ vertexShader: PROOF_VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, transparent: true, blending: blend ? NormalBlending : NoBlending });
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, this.z);
    mesh.renderOrder = this.depth++;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return mesh;
  }

  /** Copies the plates, because the figure reuses its picture for the next print. */
  static keep(renderer: WebGLRenderer, texture: Texture): Texture {
    const image = texture.image as { width: number; height: number };
    const copy = new WebGLRenderTarget(image.width, image.height, { colorSpace: NoColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
    const scene = new Scene();
    const material = new ShaderMaterial({ uniforms: { uMap: { value: texture } }, blending: NoBlending, depthTest: false,
      vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "uniform sampler2D uMap; varying vec2 v; void main() { gl_FragColor = texture2D(uMap, v); }" });
    scene.add(new Mesh(new PlaneGeometry(2, 2), material));
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(copy);
    renderer.render(scene, new OrthographicCamera(-1, 1, 1, -1, 0, 1));
    renderer.setRenderTarget(before);
    return copy.texture;
  }

  /** A paper shape with a soft shadow under it. */
  private paper(shape: CutShape, width: number, height: number, x: number, y: number): BufferGeometry {
    const geometry = shapeGeometry(shape, width, height);
    for (let step = 0; step < 5; step++) {
      this.put(geometry, PLAIN_FRAGMENT, { uTone: { value: new Vector3(0, 0, 0) }, uAlpha: { value: 0.16 }, uSize: { value: new Vector2(1, 1) } }, x + 0.012 + step * 0.006, y - 0.016 - step * 0.008, true);
    }
    this.put(geometry, PLAIN_FRAGMENT, { uTone: { value: new Vector3(0.66, 0.6, 0.5) }, uAlpha: { value: 1 }, uSize: { value: new Vector2(width, height) } }, x + 0.0045, y - 0.006);
    return geometry;
  }

  /** Lays the figure on the page. Returns a function that prints the named hands again, straight onto whatever lies there by then: a ball under their fingers. */
  figure(renderer: WebGLRenderer, picture: FigurePicture, x: number, floor: number, news: number, seed: number): (hands: readonly Side[]) => void {
    const { shape, width, height, origin } = picture;
    const left = x - origin[0] * width;
    const bottom = floor - (1 - origin[1]) * height;
    const geometry = this.paper(shape, width, height, left, bottom);
    const inks = {
      uFlats: { value: Proof.keep(renderer, picture.flats) }, uPlate: { value: Proof.keep(renderer, picture.ink) }, uSize: { value: new Vector2(width, height) },
      uSeed: { value: new Vector2(seed * 3.7, seed * 1.3) }, uNews: { value: news }, uPitch: { value: this.pitch },
    };
    this.put(geometry, PROOF_FRAGMENT, { ...inks, uHands: { value: [new Vector4(), new Vector4()] }, uGrip: { value: 0 } }, left, bottom);
    return (hands) => {
      if (hands.length === 0) return;
      const long = picture.anchors.handL.size * height;
      const lines = hands.map((side) => {
        const { at, angle } = side === "L" ? picture.anchors.handL : picture.anchors.handR;
        const [midX, midY, upX, upY] = [at[0] * width, (1 - at[1]) * height, Math.sin(angle) * long, Math.cos(angle) * long];
        return new Vector4(midX + upX * 0.35, midY + upY * 0.35, midX - upX * 0.6, midY - upY * 0.6);
      });
      this.put(geometry, PROOF_FRAGMENT, { ...inks, uHands: { value: [lines[0], lines[1] ?? lines[0]] }, uGrip: { value: long * 0.62 } }, left, bottom, true);
    };
  }

  static skinOf(face: Face): string { return face[7] === "bw" ? "#9b9288" : face[7]; }

  /** A photo head on its neck: first its cream border, which goes under the body, then the photo itself, printed in ink like everything else. */
  async face(url: string, face: Face, chin: readonly [number, number], lean: number, news: number): Promise<{ border(): void; print(): void }> {
    const photo = await this.loader.loadAsync(url);
    photo.colorSpace = NoColorSpace;
    photo.generateMipmaps = true;
    photo.minFilter = LinearMipmapLinearFilter;
    photo.anisotropy = 8;
    const [width, height, neckX, neckY, , eyes, tilt, skin, packed] = face;
    const unit = EYES_TO_CHIN / eyes;
    const angle = lean - (tilt * Math.PI) / 180;
    const pin = [chin[0] - Math.sin(lean) * THROAT, chin[1] - Math.cos(lean) * THROAT] as const;
    const bytes = Uint8Array.from(atob(packed), (letter) => letter.charCodeAt(0));
    const outline = Array.from({ length: bytes.length >> 1 }, (_, i) => [(bytes[i * 2] as number) / 255, (bytes[i * 2 + 1] as number) / 255] as const);
    const place = (mesh: Mesh): void => { mesh.rotation.z = -angle; };
    const [wide, tall] = [width * unit, height * unit];
    return {
      border: () => {
        const shape = shapeGeometry({ aspect: width / height, outline }, wide, tall);
        shape.translate((-neckX / width) * wide, -(1 - neckY / height) * tall, 0);
        for (let step = 0; step < 5; step++) place(this.put(shape, PLAIN_FRAGMENT, { uTone: { value: new Vector3(0, 0, 0) }, uAlpha: { value: 0.16 }, uSize: { value: new Vector2(1, 1) } }, pin[0] + 0.012 + step * 0.006, pin[1] - 0.016 - step * 0.008, true));
        place(this.put(shape, PLAIN_FRAGMENT, { uTone: { value: new Vector3(0.66, 0.6, 0.5) }, uAlpha: { value: 1 }, uSize: { value: new Vector2(wide, tall) } }, pin[0] + 0.0045, pin[1] - 0.006));
        place(this.put(shape, PLAIN_FRAGMENT, { uTone: { value: new Vector3(0.957, 0.914, 0.816) }, uAlpha: { value: 1 }, uSize: { value: new Vector2(wide, tall) } }, pin[0], pin[1]));
      },
      print: () => {
        const sheet = new PlaneGeometry(wide, tall);
        sheet.translate(wide / 2 - (neckX / width) * wide, tall / 2 - (1 - neckY / height) * tall, 0);
        place(this.put(sheet, HEAD_FRAGMENT, {
          uPhoto: { value: photo }, uSize: { value: new Vector2(wide, tall) }, uNews: { value: Math.max(news, skin === "bw" ? 1 : 0) }, uPitch: { value: this.pitch * 0.72 }, uTexel: { value: new Vector2(1 / width, 1 / height) },
        }, pin[0], pin[1], true));
      },
    };
  }

  /** The photo head, chin on the chin, with its own border. */
  async head(url: string, chin: readonly [number, number], angle: number, tall: number, rise: number, news: number): Promise<boolean> {
    let photo: Texture;
    try { photo = await this.loader.loadAsync(url); } catch { return false; }
    photo.colorSpace = NoColorSpace;
    photo.generateMipmaps = true;
    photo.minFilter = LinearMipmapLinearFilter;
    const image = photo.image as HTMLImageElement;
    const width = (tall * image.width) / image.height;
    const geometry = new PlaneGeometry(width, tall);
    geometry.translate(0, tall * (rise - 0.5), 0);
    const mesh = this.put(geometry, HEAD_FRAGMENT, { uPhoto: { value: photo }, uSize: { value: new Vector2(width, tall) }, uNews: { value: news }, uPitch: { value: this.pitch * 0.72 }, uTexel: { value: new Vector2(1 / image.width, 1 / image.height) } }, chin[0], chin[1], true);
    mesh.rotation.z = -angle;
    return true;
  }

  ball(x: number, y: number, radius: number, turn: Quat): void {
    const round: CutShape = { aspect: 1, outline: Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * Math.PI * 2; return [0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5] as const; }) };
    const full = radius * 2.42;
    this.put(this.paper(round, full, full, x - full / 2, y - full / 2), PLAIN_FRAGMENT, { uTone: { value: new Vector3(0.957, 0.914, 0.816) }, uAlpha: { value: 1 }, uSize: { value: new Vector2(full, full) } }, x - full / 2, y - full / 2);
    const spin = new Matrix3().setFromMatrix4(new Matrix4().makeRotationFromQuaternion(new Quaternion(...turn).invert()));
    this.put(new PlaneGeometry(radius * 2, radius * 2), BALL_FRAGMENT, { uTurn: { value: spin }, uPitch: { value: this.pitch }, uSize: { value: new Vector2(radius * 2, radius * 2) } }, x, y, true);
  }

  /** Draws the table: `metres` high, left edge and floor at 0 plus `low`. */
  show(renderer: WebGLRenderer, wide: number, high: number, metres: number, low: number, eye?: Camera): void {
    const camera = eye ?? new OrthographicCamera(0, (metres * wide) / high, metres + low, low, -10, 10);
    renderer.setRenderTarget(null);
    renderer.setClearColor(new Color("#1b1917"), 1);
    renderer.clear();
    renderer.render(this.scene, camera);
  }
}

export function shapeGeometry(shape: CutShape, width: number, height: number): BufferGeometry {
  const ring = (points: readonly (readonly [number, number])[]): Vector2[] => points.map(([x, y]) => new Vector2(x, 1 - y));
  let outline = ring(shape.outline);
  if (ShapeUtils.isClockWise(outline)) outline = outline.reverse();
  const holes = (shape.holes ?? []).map((hole) => { const turned = ring(hole); return ShapeUtils.isClockWise(turned) ? turned : turned.reverse(); });
  const faces = ShapeUtils.triangulateShape(outline, holes);
  const all = [...outline, ...holes.flat()];
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(all.flatMap(({ x, y }) => [x * width, y * height, 0])), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(all.flatMap(({ x, y }) => [x, y])), 2));
  geometry.setIndex(faces.flat());
  return geometry;
}
