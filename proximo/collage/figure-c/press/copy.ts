import { BufferAttribute, BufferGeometry, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, NoColorSpace, OrthographicCamera, RawShaderMaterial, Scene, Sphere, Vector3, WebGLRenderTarget, type Texture, type WebGLRenderer } from "three";

export const COPY_VERTEX = /* glsl */ `
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`;

/** Smooth edges are wanted in the colours and in the ink, but a garment number must stay a number: a mixed one takes the number most of its neighbours have. */
const COPY_FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D uFlats;
uniform sampler2D uInk;
layout(location = 0) out vec4 outFlats;
layout(location = 1) out vec4 outInk;
float number(ivec2 at) { vec4 ink = texelFetch(uInk, at, 0); return ink.a < 0.02 ? -1.0 : ink.b / ink.a * 5.0; }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  outFlats = texelFetch(uFlats, at, 0);
  outInk = texelFetch(uInk, at, 0);
  float own = number(at);
  if (own < -0.5) return;
  float near = max(max(abs(number(at + ivec2(1, 0)) - own), abs(number(at - ivec2(1, 0)) - own)), max(abs(number(at + ivec2(0, 1)) - own), abs(number(at - ivec2(0, 1)) - own)));
  if (near > 0.02) {
    float votes[6] = float[6](0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
      float other = number(at + ivec2(x, y));
      int slot = int(floor(other + 0.5));
      if (other > -0.5 && abs(other - float(slot)) < 0.03) votes[clamp(slot, 0, 5)] += 1.0;
    }
    float most = 0.0;
    for (int i = 0; i < 6; i++) if (votes[i] > most) { most = votes[i]; own = float(i); }
  }
  outInk.b = floor(own + 0.5) / 5.0;
}`;

export interface PlateSize { readonly width: number; readonly height: number }

/** A figure's own two plates. */
export const plates = ({ width, height }: PlateSize): WebGLRenderTarget =>
  new WebGLRenderTarget(width, height, { count: 2, depthBuffer: false, colorSpace: NoColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 4 });

/** Figures are drawn on one big smooth sheet that everybody shares, and then copied onto their own two plates. So only one sheet needs the memory. */
export class Copier {
  private readonly sheets = new Map<string, WebGLRenderTarget>();
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly uniforms = { uFlats: { value: null as Texture | null }, uInk: { value: null as Texture | null } };
  private readonly material = new RawShaderMaterial({ glslVersion: GLSL3, uniforms: this.uniforms, vertexShader: COPY_VERTEX, fragmentShader: COPY_FRAGMENT, depthTest: false, depthWrite: false, blending: NoBlending });
  private readonly triangle = new BufferGeometry();

  constructor(private readonly renderer: WebGLRenderer) {
    this.triangle.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2));
    this.triangle.boundingSphere = new Sphere(new Vector3(), 1e6);
    const mesh = new Mesh(this.triangle, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  sheet({ width, height }: PlateSize): WebGLRenderTarget {
    const name = `${width}x${height}`;
    let sheet = this.sheets.get(name);
    if (!sheet) { sheet = new WebGLRenderTarget(width, height, { count: 2, samples: 0, colorSpace: NoColorSpace }); this.sheets.set(name, sheet); }
    return sheet;
  }

  copy(from: WebGLRenderTarget, to: WebGLRenderTarget): void {
    this.uniforms.uFlats.value = from.textures[0] ?? null;
    this.uniforms.uInk.value = from.textures[1] ?? null;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.scene, this.camera);
  }

  /** Gives a sheet back that nobody draws on any more. */
  drop({ width, height }: PlateSize): void { const name = `${width}x${height}`; this.sheets.get(name)?.dispose(); this.sheets.delete(name); }
  get scenes(): readonly Scene[] { return [this.scene]; }
  dispose(): void { for (const sheet of this.sheets.values()) sheet.dispose(); this.sheets.clear(); this.material.dispose(); this.triangle.dispose(); }
}
