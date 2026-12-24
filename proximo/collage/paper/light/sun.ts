import { Color, DoubleSide, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoBlending, NoColorSpace, OrthographicCamera, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget } from "three";
import type { BufferGeometry, IUniform, Material, Object3D, Texture, WebGLRenderer } from "three";
import type { Quality } from "../../contract/views";
import { BEND } from "../press/bend";

/** Toward the key light: upper left, a little in front. The same direction the engine and the interface use. */
export const KEY_LIGHT = new Vector3(-0.46, 0.78, 0.43).normalize();
/** The part of the floor that catches shadows, and the height above which everything counts as equally high. */
const AREA = { x: 0, z: 5, size: 19 } as const;
const TOP = 6;
const DOTS: Record<Quality, number> = { low: 512, mid: 1024, high: 1024 };

/**
 * The shadow picture is taken from the sun but laid out on the floor: every caster is pushed down along the light until it lies on y = 0.
 * red: something is in the way. green: how high it is. blue: how close to the floor it stands, for contact shadows (not for loose paper lying about).
 */
const shadeVertex = (placed: string): string => /* glsl */ `
#ifdef PAPER
attribute vec2 rim;
${BEND}
#endif
${placed}
uniform vec4 pkSunArea;
uniform vec4 pkSunSlope;
varying float vHigh;
varying float vFar;
void main() {
  vec3 p = position;
  vFar = 0.0;
  #ifdef PAPER
  vFar = rim.y;
  vec3 n = vec3(0.0, 0.0, 1.0);
  p = bendPaper(p, n);
  #endif
  vec4 world = vec4(p, 1.0);
  #ifdef USE_INSTANCING
  world = instanceMatrix * world;
  #endif
  world = modelMatrix * world;
  #ifdef PLACED
  world = vec4(pkPlace(), 1.0);
  /* Paper high in the air leaves no shadow, or it would print spots on the faces below. */
  if (pkThere < 0.5 || world.y > 0.8) world.y = -1000.0;
  #endif
  vHigh = world.y;
  vec2 at = (world.xz - pkSunSlope.xy * world.y - pkSunArea.xy) * pkSunArea.z;
  gl_Position = vec4(at * 2.0, 0.98 - clamp(world.y / pkSunSlope.w, 0.0, 1.0) * 1.9, 1.0);
}`;
const SHADE_FRAGMENT = /* glsl */ `
uniform vec4 pkSunSlope;
varying float vHigh;
varying float vFar;
void main() { if (vFar < -0.001) discard; gl_FragColor = vec4(1.0, clamp(vHigh / pkSunSlope.w, 0.0, 1.0), CONTACT * exp(-max(vHigh, 0.0) * 5.0), 1.0); }`;

export interface Caster { readonly mesh: Mesh; readonly lean: BufferGeometry; readonly material: Material }

export interface Sun {
  readonly uniforms: { pkSun: IUniform<Texture>; pkSunArea: IUniform<Vector4>; pkSunSlope: IUniform<Vector4>; pkToLight: IUniform<Vector3> };
  /** The shadow drawing of anything whose points are already where they should be. */
  readonly plain: Material;
  /** The same for paper that flies or lies about: no dark spot where it touches the floor. */
  readonly loose: Material;
  /** The shadow drawing of a piece that can bend. `bend` is shared with its print. */
  casterMaterial(bend: IUniform<Vector4>): Material;
  /** The shadow drawing of something whose vertex shader finds its own place. `glsl` has `vec3 pkPlace()`, in the world, and sets `pkThere`. */
  placedMaterial(glsl: string, uniforms: Record<string, IUniform>): Material;
  /** Draw the shadows again if anything that casts one has moved. */
  update(scene: Object3D, quality: Quality): void;
  /** Something changed that cannot be seen from its place in the world, such as a bend or a new cut. */
  touch(): void;
  restore(): void;
  dispose(): void;
}

const proxies = new WeakMap<Mesh, Mesh>();
const papers = new WeakMap<Mesh, { lean: () => BufferGeometry; material: Material }>();

/** Tell the sun how to draw a piece of the kit. Other meshes are drawn plainly, or with their own `customDepthMaterial`. */
export const registerCaster = (mesh: Mesh, lean: () => BufferGeometry, material: Material): void => { papers.set(mesh, { lean, material }); };

export function createSun(renderer: WebGLRenderer): Sun {
  const uniforms: Sun["uniforms"] = {
    pkSun: { value: null as unknown as Texture },
    pkSunArea: { value: new Vector4(AREA.x, AREA.z, 1 / AREA.size, 1024) },
    pkSunSlope: { value: new Vector4(KEY_LIGHT.x / KEY_LIGHT.y, KEY_LIGHT.z / KEY_LIGHT.y, 0.17, TOP) },
    pkToLight: { value: KEY_LIGHT.clone() },
  };
  const target = new WebGLRenderTarget(DOTS.high, DOTS.high, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace });
  uniforms.pkSun.value = target.texture;
  const table = new Scene();
  table.matrixWorldAutoUpdate = false;
  const eye = new OrthographicCamera(-500, 500, 500, -500, -500, 500);
  const base = { pkSunArea: uniforms.pkSunArea, pkSunSlope: uniforms.pkSunSlope };
  const make = (extra: Record<string, IUniform>, defines: Record<string, string>, placed = ""): ShaderMaterial => new ShaderMaterial({ uniforms: { ...base, ...extra }, defines: { CONTACT: "1.0", ...defines }, vertexShader: shadeVertex(placed), fragmentShader: SHADE_FRAGMENT, side: DoubleSide, blending: NoBlending });
  const plain = make({}, {});
  const loose = make({}, { CONTACT: "0.0" });
  const seen = new Map<Mesh, Matrix4>();
  const casters: Mesh[] = [];
  const clear = new Color();
  let stale = true;

  const gather = (scene: Object3D): void => {
    casters.length = 0;
    scene.traverseVisible((object) => { if (object instanceof Mesh && object.castShadow) casters.push(object); });
    if (casters.length !== seen.size) stale = true;
    for (const mesh of casters) {
      const last = seen.get(mesh);
      if (!last || !last.equals(mesh.matrixWorld)) { stale = true; break; }
    }
  };

  const draw = (): void => {
    table.clear();
    seen.clear();
    for (const mesh of casters) {
      seen.set(mesh, mesh.matrixWorld.clone());
      const paper = papers.get(mesh);
      let proxy = proxies.get(mesh);
      if (!proxy) {
        proxy = mesh instanceof InstancedMesh ? new InstancedMesh(mesh.geometry, plain, 0) : new Mesh();
        proxy.matrixAutoUpdate = false;
        proxy.frustumCulled = false;
        proxies.set(mesh, proxy);
      }
      if (mesh instanceof InstancedMesh && proxy instanceof InstancedMesh) { proxy.instanceMatrix = mesh.instanceMatrix; proxy.count = mesh.count; }
      proxy.geometry = paper ? paper.lean() : mesh.geometry;
      proxy.material = paper ? paper.material : mesh.customDepthMaterial ?? plain;
      proxy.matrixWorld.copy(mesh.matrixWorld);
      table.add(proxy);
    }
    const before = renderer.getRenderTarget();
    const alpha = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(table, eye);
    renderer.setRenderTarget(before);
    renderer.setClearColor(clear, alpha);
    table.clear();
  };

  return {
    uniforms,
    plain,
    loose,
    casterMaterial: (bend) => make({ uBend: bend }, { PAPER: "" }),
    placedMaterial: (glsl, extra) => make(extra, { PLACED: "", CONTACT: "0.0" }, glsl),
    update(scene, quality) {
      const dots = DOTS[quality];
      if (target.width !== dots) { target.setSize(dots, dots); stale = true; }
      uniforms.pkSunArea.value.w = dots;
      gather(scene);
      if (!stale) return;
      stale = false;
      draw();
    },
    touch: () => { stale = true; },
    restore: () => { stale = true; },
    dispose() { target.dispose(); plain.dispose(); loose.dispose(); seen.clear(); },
  };
}
