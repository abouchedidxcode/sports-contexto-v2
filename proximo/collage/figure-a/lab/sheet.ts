import { BufferAttribute, BufferGeometry, Color, GLSL3, Group, Mesh, OrthographicCamera, RawShaderMaterial, Scene, ShapeUtils, Vector2, type Texture, type WebGLRenderer } from "three";
import type { FigurePicture, Point, Rig } from "../../contract";
import type { Head } from "../../cast/heads";
import { HEAD_FRAGMENT, STOCK_FRAGMENT, STOCK_VERTEX } from "./stock.glsl";

export interface Placement {
  /** Where the figure's origin stands on the sheet, pixels from the left and from the bottom. */
  x: number; y: number;
  /** Pixels per metre. */
  scale: number;
  news: number;
  dot?: number;
  seed?: number;
}

/** The black page the contest sheets are laid out on. Everything is drawn straight into the canvas, back to front. */
export class Sheet {
  private readonly scene = new Scene();
  private readonly camera: OrthographicCamera;
  private readonly trash: { dispose(): void }[] = [];

  constructor(private readonly renderer: WebGLRenderer, readonly width: number, readonly height: number) {
    renderer.setSize(width, height, false);
    this.camera = new OrthographicCamera(0, width, height, 0, -10, 10);
    this.clear();
  }

  clear(): void {
    this.renderer.setRenderTarget(null);
    this.renderer.setClearColor(new Color("#1b1917"), 1);
    this.renderer.clear();
  }

  /** Lays one cut-out on the page, with its shadow and the edge of the card. */
  lay(picture: FigurePicture, place: Placement): void {
    const wide = picture.width * place.scale; const tall = picture.height * place.scale;
    const x = place.x - picture.origin[0] * wide; const y = place.y - (1 - picture.origin[1]) * tall;
    const geometry = shapeGeometry(picture.shape.outline, picture.shape.holes ?? []);
    const seed = place.seed ?? 1;
    const uniforms = (plain: number, tint: Color, fade: number): Record<string, { value: unknown }> => ({
      uFlats: { value: picture.flats }, uInk: { value: picture.ink }, uMetres: { value: new Vector2(picture.width, picture.height) }, uNews: { value: place.news }, uDot: { value: place.dot ?? 0.0185 },
      uSlip: { value: new Vector2(-0.0045, 0.0035) }, uSeed: { value: seed }, uPlain: { value: plain }, uTint: { value: tint }, uFade: { value: fade },
    });
    const put = (plain: number, tint: string, fade: number, dx: number, dy: number, grow = 0): void => {
      const material = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: STOCK_VERTEX, fragmentShader: STOCK_FRAGMENT, uniforms: uniforms(plain, new Color(tint).convertLinearToSRGB(), fade), transparent: true, depthTest: false, depthWrite: false });
      const mesh = new Mesh(geometry, material);
      mesh.position.set(x + dx - wide * grow * 0.5, y + dy - tall * grow * 0.5, 0); mesh.scale.set(wide * (1 + grow), tall * (1 + grow), 1); mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.renderer.render(this.scene, this.camera);
      this.scene.remove(mesh);
      material.dispose();
    };
    const t = Math.max(1, place.scale * 0.006);
    for (let i = 5; i >= 1; i--) put(1, "#000000", 0.13, i * t * 0.9 + t, -i * t * 1.1 - t);
    put(1, "#a99a7c", 1, t * 0.55, -t * 0.7);
    put(0, "#ffffff", 1, 0, 0);
    geometry.dispose();
  }

  /** Pins the photo head where the neck is, the way the cast does it. */
  pin(picture: FigurePicture, rig: Rig, head: Head, place: Placement): void {
    if (!head.photo) return;
    const { neck } = picture.anchors; const { scale } = place;
    const [qx, qy, qz, qw] = rig.turn.head;
    const upX = 2 * (qx * qy - qw * qz); const upY = 1 - 2 * (qx * qx + qz * qz); const upZ = 2 * (qy * qz + qw * qx);
    const aheadX = 2 * (qx * qz + qw * qy); const aheadZ = 1 - 2 * (qx * qx + qy * qy);
    const roll = Math.atan2(upX, Math.max(upY, 0.2)); const yaw = Math.atan2(aheadX, Math.max(aheadZ, 0.2)) * 0.45; const nod = Math.asin(Math.min(Math.max(upZ, -1), 1)) * 0.35;
    const x = place.x + ((neck.at[0] - picture.origin[0]) * picture.width - Math.sin(neck.angle) * head.reach) * scale;
    const y = place.y + ((picture.origin[1] - neck.at[1]) * picture.height - Math.cos(neck.angle) * head.reach) * scale;
    const tall = head.height * scale; const wide = tall * head.shape.aspect;
    const geometry = shapeGeometry(head.shape.outline, head.shape.holes ?? []);
    const material = (plain: number, tint: string, fade: number): RawShaderMaterial => new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader: STOCK_VERTEX, fragmentShader: HEAD_FRAGMENT, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uPhoto: { value: head.photo }, uMetres: { value: new Vector2(head.height * head.shape.aspect, head.height) }, uNews: { value: place.news }, uDot: { value: (place.dot ?? 0.0185) * 0.62 }, uPlain: { value: plain }, uTint: { value: new Color(tint).convertLinearToSRGB() }, uFade: { value: fade }, uSeed: { value: place.seed ?? 1 } },
    });
    const put = (look: RawShaderMaterial, dx: number, dy: number): void => {
      const mesh = new Mesh(geometry, look); const hang = new Group();
      mesh.position.set(-head.pin[0] * wide, -(1 - head.pin[1]) * tall, 0); mesh.scale.set(wide, tall, 1); mesh.frustumCulled = false;
      hang.add(mesh); hang.position.set(x + dx, y + dy, 0); hang.rotation.z = head.tilt - roll; hang.scale.set(Math.cos(yaw), Math.cos(nod), 1);
      this.scene.add(hang); this.renderer.render(this.scene, this.camera); this.scene.remove(hang); look.dispose();
    };
    const t = Math.max(1, scale * 0.006);
    for (let i = 4; i >= 1; i--) put(material(1, "#000000", 0.12), i * t * 0.8 + t, -i * t);
    put(material(0, "#ffffff", 1), 0, 0);
    geometry.dispose();
  }

  /** A picture as it is, for looking at plates. */
  raw(texture: Texture, x: number, y: number, wide: number, tall: number, channel = -1): void {
    const geometry = shapeGeometry([[0, 0], [1, 0], [1, 1], [0, 1]], []);
    const material = new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader: STOCK_VERTEX, depthTest: false, depthWrite: false, uniforms: { uMap: { value: texture }, uChannel: { value: channel } },
      fragmentShader: "precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uMap; uniform int uChannel; void main() { vec4 t = texture(uMap, vUv); o = vec4(uChannel < 0 ? t.rgb : vec3(t[uChannel]), 1.0); }",
    });
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, 0); mesh.scale.set(wide, tall, 1); mesh.frustumCulled = false;
    this.scene.add(mesh); this.renderer.render(this.scene, this.camera); this.scene.remove(mesh);
    material.dispose(); geometry.dispose();
  }

  dispose(): void { for (const item of this.trash) item.dispose(); }
}

/** Fractions of the picture, y down, to a flat mesh one unit wide and tall, y up. */
export function shapeGeometry(outline: readonly Point[], holes: readonly (readonly Point[])[]): BufferGeometry {
  const turn = (points: readonly Point[], clockwise: boolean): Vector2[] => {
    const made = points.map(([px, py]) => new Vector2(px, 1 - py));
    return ShapeUtils.isClockWise(made) === clockwise ? made : made.reverse();
  };
  const rim = turn(outline, false); const inner = holes.map((hole) => turn(hole, true));
  const faces = ShapeUtils.triangulateShape(rim, inner);
  const all = [...rim, ...inner.flat()];
  const position = new Float32Array(all.length * 3); const uv = new Float32Array(all.length * 2);
  all.forEach((point, i) => { position[i * 3] = point.x; position[i * 3 + 1] = point.y; uv[i * 2] = point.x; uv[i * 2 + 1] = point.y; });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(faces.flat());
  return geometry;
}
