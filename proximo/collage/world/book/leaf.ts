import { Vector2, Vector3, Vector4, type IUniform } from "three";
import { HEM, SPINE_Z } from "../layout";

/**
 * How a page bends. A page is a strip with an angle for every distance from the binding: 0 lies on the desk, 90 degrees stands upright, more
 * leans back over. Shader and script work out the same surface from the same numbers, so anything can ride on a turning page.
 */
const NODES = 46;
/** A wide page that is lifted by one corner reaches this far behind the binding, measured along the way it curls. */
const FIRST = -10;
const LAST = 28.25;
const STEP = (LAST - FIRST) / (NODES - 1);
/** Distance from the binding of every node. */
export const nodeAt = (node: number): number => FIRST + node * STEP;
/** The black paper of a wall ends here, a hand above its torn hem. */
const HEM_NODE = Math.ceil((HEM + 0.3 - FIRST) / STEP);

export interface LeafUniforms { readonly [name: string]: IUniform; uCurl: IUniform<Vector3[]>; uLeaf: IUniform<Vector4>; uGates: IUniform<Vector2> }

/** `NAME` is replaced so that one shader can follow two pages. `q` is x, height above the paper and z on the flat page. */
export const leafShader = (name = ""): string => /* glsl */ `
uniform vec3 uCurl${name}[${NODES}]; // along the strip, up, angle
uniform vec4 uLeaf${name};           // sine and cosine of the direction it curls in, half width of the middle, height of the whole page
uniform vec2 uGates${name};          // fold of the left and right flap: 0 open, pi closed over the top side, -pi closed under the page
vec3 onLeaf${name}(vec3 q, inout vec3 n) {
  float side = q.x < 0.0 ? -1.0 : 1.0;
  float beyond = abs(q.x) - uLeaf${name}.z;
  float fold = q.x < 0.0 ? uGates${name}.x : uGates${name}.y;
  if (beyond > 0.0 && abs(fold) > 0.0005) {
    float c = cos(fold), s = sin(fold);
    /* Over the top there is a whole court between the flap and its page, underneath there is nothing. */
    float stack = (fold > 0.0 ? (side < 0.0 ? 0.13 : 0.17) : (side < 0.0 ? 0.05 : 0.09)) * fold / 3.14159;
    q = vec3(side * (uLeaf${name}.z + beyond * c - q.y * s), beyond * s + q.y * c + stack, q.z);
    n = vec3(side * (n.x * side * c - n.y * s), n.x * side * s + n.y * c, n.z);
  }
  vec2 d = uLeaf${name}.xy;
  vec2 at = vec2(q.x, q.z - (${SPINE_Z.toFixed(3)}));
  float t = dot(at, d);
  float k = clamp((t - (${FIRST.toFixed(3)})) / ${STEP.toFixed(6)}, 0.0, ${(NODES - 1.001).toFixed(3)});
  int i = int(k);
  float f = k - float(i);
  vec3 a = uCurl${name}[i], b = uCurl${name}[i + 1];
  float ff = f * f, fff = ff * f;
  vec2 from = vec2(cos(a.z), sin(a.z)) * ${STEP.toFixed(6)}, to = vec2(cos(b.z), sin(b.z)) * ${STEP.toFixed(6)};
  vec2 p = a.xy * (2.0 * fff - 3.0 * ff + 1.0) + from * (fff - 2.0 * ff + f) + b.xy * (3.0 * ff - 2.0 * fff) + to * (fff - ff);
  float angle = mix(a.z, b.z, f);
  float ca = cos(angle), sa = sin(angle);
  vec2 foot = at - d * t;
  vec2 floorAt = foot + d * (p.x - q.y * sa);
  float along = n.x * d.x + n.z * d.y;
  vec2 across = n.xz - d * along;
  float tipped = along * ca - n.y * sa;
  n = vec3(across.x + d.x * tipped, along * sa + n.y * ca, across.y + d.y * tipped);
  return vec3(floorAt.x, p.y + q.y * ca + uLeaf${name}.w, floorAt.y + (${SPINE_Z.toFixed(3)}));
}`;

export class Leaf {
  /** Radians from the desk at every node. Set them, then call `settle`. */
  readonly angles = new Float32Array(NODES);
  readonly gates = new Vector2();
  /** Direction the page curls in: 0 straight back to the binding, positive from the near right corner. Radians. */
  lean = 0;
  /** Half the width of the part between the flaps. */
  middle = 100;
  lift = 0;
  readonly uniforms: LeafUniforms = {
    uCurl: { value: Array.from({ length: NODES }, () => new Vector3()) }, uLeaf: { value: new Vector4(0, 1, 100, 0) }, uGates: { value: new Vector2() },
  };
  /** Goes up whenever the surface changed. */
  version = 0;
  /** The same page for a shorter sheet glued to its back: everything beyond this distance from the binding is folded away to nothing. */
  readonly short: { readonly uniforms: LeafUniforms } = {
    uniforms: { uCurl: { value: Array.from({ length: NODES }, () => new Vector3()) }, uLeaf: this.uniforms.uLeaf, uGates: this.uniforms.uGates },
  };

  constructor() { this.flat(); }

  /** Lies on the desk. */
  flat(lift = 0): this { this.angles.fill(0); this.lean = 0; this.lift = lift; return this.settle(); }
  /** Stands against the back, like the wall of the arena. */
  upright(): this { this.angles.fill(Math.PI / 2); this.lean = 0; this.lift = 0; return this.settle(); }

  /** Shape by a function from the distance to the binding to an angle in radians. */
  shape(angle: (distance: number) => number): this {
    for (let i = 0; i < NODES; i++) this.angles[i] = angle(nodeAt(i));
    return this.settle();
  }

  /** Works out the surface from the angles. Paper bends but never stretches, so the length along the strip stays true. */
  settle(): this {
    const curl = this.uniforms.uCurl.value;
    const origin = -FIRST / STEP;
    const start = Math.floor(origin);
    let [along, up] = [0, 0];
    const part = (from: number, to: number, share: number): readonly [number, number] => {
      const middle = from + (to - from) * 0.5;
      return [((Math.cos(from) + 4 * Math.cos(middle) + Math.cos(to)) / 6) * STEP * share, ((Math.sin(from) + 4 * Math.sin(middle) + Math.sin(to)) / 6) * STEP * share];
    };
    const angleAt = (node: number): number => this.angles[Math.min(NODES - 1, Math.max(0, node))] ?? 0;
    const share = origin - start;
    const [backX, backY] = part(angleAt(start), angleAt(start + 1), share);
    [along, up] = [-backX, -backY];
    for (let i = start; i < NODES; i++) {
      curl[i]?.set(along, up, angleAt(i));
      const [stepX, stepY] = part(angleAt(i), angleAt(i + 1), 1);
      along += stepX; up += stepY;
    }
    [along, up] = [-backX, -backY];
    for (let i = start - 1; i >= 0; i--) {
      const [stepX, stepY] = part(angleAt(i), angleAt(i + 1), 1);
      along -= stepX; up -= stepY;
      curl[i]?.set(along, up, angleAt(i));
    }
    this.uniforms.uLeaf.value.set(Math.sin(this.lean), Math.cos(this.lean), this.middle, this.lift);
    this.uniforms.uGates.value.copy(this.gates);
    const last = curl[HEM_NODE] as Vector3;
    this.short.uniforms.uCurl.value.forEach((node, i) => node.copy(i > HEM_NODE ? last : curl[i] as Vector3));
    this.version++;
    return this;
  }

  /** The same surface as in the shader: where a place on the flat page is now, and which way the paper faces there. */
  point(x: number, height: number, z: number, into: Vector3, facing?: Vector3): Vector3 {
    const { x: sine, y: cosine, w: lift } = this.uniforms.uLeaf.value;
    const curl = this.uniforms.uCurl.value;
    const depth = z - SPINE_Z;
    const distance = x * sine + depth * cosine;
    const place = Math.min(NODES - 1.001, Math.max(0, (distance - FIRST) / STEP));
    const i = Math.floor(place);
    const f = place - i;
    const from = curl[i] as Vector3;
    const to = curl[i + 1] as Vector3;
    const [ff, fff] = [f * f, f * f * f];
    const [h0, h1, h2, h3] = [2 * fff - 3 * ff + 1, (fff - 2 * ff + f) * STEP, 3 * ff - 2 * fff, (fff - ff) * STEP];
    const along = from.x * h0 + Math.cos(from.z) * h1 + to.x * h2 + Math.cos(to.z) * h3;
    const up = from.y * h0 + Math.sin(from.z) * h1 + to.y * h2 + Math.sin(to.z) * h3;
    const angle = from.z + (to.z - from.z) * f;
    const [ca, sa] = [Math.cos(angle), Math.sin(angle)];
    const reach = along - height * sa - distance;
    facing?.set(-sa * sine, ca, -sa * cosine);
    return into.set(x + sine * reach, up + height * ca + lift, z + cosine * reach);
  }
}

/** Let a shader follow this page. `name` as given to `leafShader`. */
export function follow(uniforms: { [name: string]: IUniform }, leaf: { readonly uniforms: LeafUniforms }, name = ""): void {
  uniforms[`uCurl${name}`] = leaf.uniforms.uCurl;
  uniforms[`uLeaf${name}`] = leaf.uniforms.uLeaf;
  uniforms[`uGates${name}`] = leaf.uniforms.uGates;
}
