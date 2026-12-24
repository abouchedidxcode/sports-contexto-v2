import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial, Vector4, type IUniform } from "three";
import { follow, leafShader, type Leaf } from "../book/leaf";
import type { Shade } from "../print/shade";
import { LID_FIRST } from "./lid";

/**
 * The seven as cut-outs glued onto the cover, all in one mesh: for everybody first the shadow, then the paper. Which drawing is shown is only a
 * number, so they can move while the page they are on is thrown over.
 */
export interface Row {
  readonly mesh: Mesh;
  /** Who is behind whom: a list of rows from the back to the front. */
  order(rows: readonly (readonly number[])[]): void;
  /** left, low, width and height of the picture in metres; feet on the page, units to a metre, height above the page. */
  place(person: number, room: Vector4, x: number, y: number, size: number, high: number): void;
  /** Part of the sheet that is shown, null for nobody. `away`: 1 still in the hand that glues it on, 0 in place. */
  show(person: number, cell: Vector4 | null, away: number): void;
  sheet(uniform: IUniform["value"], dotsToAMetre: number, width: number, height: number): void;
  /** Middle and radius of the ball beside the first one, for its shadow. */
  ball(x: number, y: number, radius: number): void;
  dispose(): void;
}

const MOST = 7;
const [ACROSS, ALONG] = [3, 10];
const vectors = (): Vector4[] => Array.from({ length: MOST }, () => new Vector4());

export function createRow(shade: Shade, page: Pick<Leaf, "uniforms">): Row {
  const uniforms: { [name: string]: IUniform } = {
    ...shade.uniforms, uSheet: { value: null }, uDot: { value: new Vector4(1, 1, 100, 0) }, uRoom: { value: vectors() }, uPlace: { value: vectors() }, uCell: { value: vectors() }, uAway: { value: new Array<number>(MOST).fill(1) },
    uBall: { value: new Vector4() },
  };
  follow(uniforms, page);
  const material = new ShaderMaterial({
    uniforms, transparent: true, side: DoubleSide,
    vertexShader: /* glsl */ `
attribute vec2 who; // which of the seven, and 0 for the shadow, 1 for the paper, 2 for the shadow of the ball
uniform vec4 uRoom[${MOST}];
uniform vec4 uPlace[${MOST}];
uniform vec4 uCell[${MOST}];
uniform float uAway[${MOST}];
uniform vec4 uBall; // middle on the page, radius
varying vec2 vUv;
varying vec4 vCell;
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vFace;
varying vec3 vKind; // kind, how high the paper is there, how dark its shadow
${leafShader()}
void main() {
  int own = int(who.x + 0.5);
  float kind = who.y;
  vec4 room = uRoom[own], place = uPlace[own];
  float away = uAway[own];
  vUv = position.xy;
  vCell = uCell[own];
  vec2 metre = room.xy + position.xy * room.zw;
  /* Glued down at the feet, a little loose toward the head. */
  float up = clamp(metre.y / 2.5, 0.0, 1.2);
  float curl = (0.035 + 0.20 * up * up) + away * 2.2;
  float turned = away * (mod(who.x, 2.0) > 0.5 ? 0.30 : -0.24);
  vec2 q2 = metre - vec2(0.0, 1.1);
  q2 = mat2(cos(turned), sin(turned), -sin(turned), cos(turned)) * q2 * (1.0 + away * 0.16) + vec2(0.0, 1.1);
  vec3 q = vec3(place.x + q2.x * place.z, 0.0, place.y - q2.y * place.z);
  vec3 n = normalize(vec3(0.0, 1.0, 0.16 * up));
  if (kind > 1.5) { q = vec3(uBall.x + (position.x * 2.0 - 1.0) * uBall.z * 1.7 + uBall.z * 0.34, 0.0, uBall.y - (position.y * 2.0 - 1.0) * uBall.z * 1.7 + uBall.z * 0.42); q.y = 0.02; n = vec3(0.0, 1.0, 0.0); }
  else if (kind < 0.5) { q.xz += (vec2(0.10, 0.13) + curl * vec2(0.42, 0.52)) * (0.55 + 0.2 * place.z); q.y = 0.015; n = vec3(0.0, 1.0, 0.0); }
  else q.y = place.w * 0.3 + curl * 0.5;
  vKind = vec3(kind, curl, 1.0 - 0.6 * away);
  vAt = q.xz;
  vec4 placed = modelMatrix * vec4(onLeaf(q, n), 1.0);
  vWorld = placed.xyz;
  vFace = mat3(modelMatrix) * n;
  vec4 seen = viewMatrix * placed;
  gl_Position = projectionMatrix * seen;
  /* The order in which they were glued on counts, not the last hair of height. */
  float first = ${(LID_FIRST + 0.12).toFixed(2)} + 4.0 * (place.w - (kind < 0.5 ? 0.02 : 0.0) + who.x * 0.001);
  float near = first * smoothstep(0.1, 0.5, dot(normalize(vFace), normalize(cameraPosition - vWorld)));
  if (near > 0.0) { vec4 nearer = projectionMatrix * (seen + vec4(0.0, 0.0, near, 0.0)); gl_Position.z = nearer.z / nearer.w * gl_Position.w; }
  if (vCell.z <= 0.0 && kind < 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`,
    fragmentShader: /* glsl */ `
${shade.glsl}
uniform sampler2D uSheet;
uniform vec4 uDot; // one dot as shares of the sheet, dots to a metre
varying vec2 vUv;
varying vec4 vCell;
varying vec2 vAt;
varying vec3 vWorld;
varying vec3 vFace;
varying vec3 vKind;
float covered(vec2 uv) { vec2 own = clamp(uv, vCell.xy, vCell.xy + vCell.zw); return own == uv ? texture2D(uSheet, uv).a : 0.0; }
void main() {
  if (!gl_FrontFacing) discard;
  pkTouch(vAt);
  vec2 uv = vCell.xy + vUv * vCell.zw;
  if (vKind.x < 0.5 || vKind.x > 1.5) {
    /* One soft dark shape, and only where it fades away it breaks up into print dots. */
    float soft = 0.0;
    if (vKind.x > 1.5) soft = 1.0 - smoothstep(0.36, 0.80, length(vUv * 2.0 - 1.0) * 1.02);
    else {
      vec2 reach = uDot.xy * uDot.z * (0.035 + 0.16 * vKind.y);
      for (int i = 0; i < 12; i++) { float turn = float(i) * 2.399963; soft += covered(uv + vec2(cos(turn), sin(turn)) * sqrt((float(i) + 0.5) / 12.0) * reach); }
      soft /= 12.0;
    }
    float core = smoothstep(0.38, 0.86, soft) * 0.62;
    float dots = pkScreen(vec3(0.0), vec3(1.0), smoothstep(0.02, 0.62, soft) * 0.85, vAt, 0.075).r * 0.62;
    float alpha = max(core, dots) * vKind.z;
    if (alpha < 0.01) discard;
    pkFinish(pkInkBlack, alpha);
    return;
  }
  vec4 ink = texture2D(uSheet, uv);
  if (ink.a < 0.02) discard;
  float edge = clamp((ink.a - 0.5) / max(fwidth(ink.a), 0.06) + 0.5, 0.0, 1.0);
  if (edge < 0.01) discard;
  vec3 tone = ink.rgb / ink.a;
  vec3 n = normalize(vFace);
  tone *= 1.0 + (dot(n, pkToLight) - pkToLight.y) * 0.62;
  pkFinish(pkShade(tone, pkLight(vWorld, n), vAt), edge);
}`,
  });
  const mesh = new Mesh(new BufferGeometry(), material);
  mesh.frustumCulled = false;
  mesh.name = "the seven";

  const vector = (name: string, person: number): Vector4 => (uniforms[name]?.value as Vector4[])[person] as Vector4;
  return {
    mesh,
    order(rows) {
      const position: number[] = [];
      const who: number[] = [];
      const grid = (person: number, kind: number, columns: number, lines: number): void => {
        for (let i = 0; i < columns; i++) for (let j = 0; j < lines; j++) {
          const [l, r, b, t] = [i / columns, (i + 1) / columns, j / lines, (j + 1) / lines];
          for (const [x, y] of [[l, b], [r, b], [r, t], [l, b], [r, t], [l, t]] as const) { position.push(x, y, 0); who.push(person, kind); }
        }
      };
      rows.forEach((row, i) => {
        if (i === rows.length - 1) grid(0, 2, 1, 1);
        for (const kind of [0, 1]) for (const person of row) grid(person, kind, ACROSS, ALONG);
      });
      mesh.geometry.dispose();
      mesh.geometry = new BufferGeometry();
      mesh.geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
      mesh.geometry.setAttribute("who", new Float32BufferAttribute(who, 2));
    },
    place(person, room, x, y, size, high) { vector("uRoom", person).copy(room); vector("uPlace", person).set(x, y, size, high); },
    show(person, cell, away) { const now = vector("uCell", person); if (cell) now.copy(cell); else now.set(0, 0, 0, 0); (uniforms.uAway?.value as number[])[person] = away; },
    sheet(value, dots, width, height) { (uniforms.uSheet as IUniform).value = value; (uniforms.uDot?.value as Vector4).set(1 / Math.max(width, 1), 1 / Math.max(height, 1), dots, 0); },
    ball(x, y, radius) { (uniforms.uBall?.value as Vector4).set(x, y, radius, 0); },
    dispose() { mesh.geometry.dispose(); material.dispose(); mesh.removeFromParent(); },
  };
}
