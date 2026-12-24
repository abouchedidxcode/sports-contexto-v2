import { GLSL3, Matrix4, Quaternion, RawShaderMaterial, SphereGeometry, Vector3, type Mesh } from "three";
import type { Rig } from "../../contract";
import { BALL_RADIUS } from "../../moves/bones";
import { PLATES } from "../print/plates.glsl";
import type { Printer, Uniforms } from "../print/printer";
import { LENS } from "../print/tubes.glsl";

const VERTEX = /* glsl */ `
precision highp float;
in vec3 position; in vec3 normal;
uniform mat4 uBall;
${LENS}
out vec3 vPlace; out vec3 vNormal; out vec3 vRound;
void main() {
  vRound = normal;
  vPlace = (uBall * vec4(position, 1.0)).xyz; vNormal = normalize((uBall * vec4(normal, 0.0)).xyz);
  gl_Position = toLine(vPlace, vNormal, 1.0, 0.0, 0.004);
}
`;
const FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
in vec3 vPlace; in vec3 vNormal; in vec3 vRound;
uniform vec4 uLens; uniform float uLine; uniform float uRadius; uniform vec3 uLeather;
${PLATES}
void main() {
  vec3 r = normalize(vRound);
  float line = uLine * 0.8;
  float ink = max(stroke(r.x * uRadius, line, uLens.w), stroke(r.y * uRadius, line, uLens.w));
  ink = max(ink, stroke((abs(r.x) - 0.5 - 0.26 * r.z * r.z) * uRadius * 1.1, line, uLens.w));
  leave(uLeather, 0.0, normalize(vNormal), SKIN, ink, vPlace.z, 1.0, 0.0);
}
`;

/**
 * Which held ball is printed together with the hands. `all`: every one, for a stage that shows a ball of its own only while nobody holds it.
 * `behind`: only where the cast lays its paper ball behind the card (`#hold` in cast/cutout.ts), so that nobody ever sees two. `none`: never.
 */
export type Balls = "all" | "behind" | "none";

/** The ball to print, if there is one. A loose ball is a cut-out of its own and belongs to the stage: one outline cannot go around two pieces of paper. */
export function inHand({ ball, at }: Rig, which: Balls = "all"): Rig["ball"] {
  if (!ball?.held || which === "none") return null;
  if (which === "all") return ball;
  if (ball.held === "both") return null;
  const wrist = ball.held === "L" ? at.wristL : at.wristR;
  return Math.hypot(ball.at[0], ball.at[1] - at.hips[1]) > 0.42 && ball.at[2] < wrist[2] + 0.16 ? ball : null;
}

/** The ball in somebody's hands. Printed with the figure, so fingers close around it and it throws its shadow on the shirt. */
export class HeldBall {
  private readonly uniforms: Uniforms;
  private readonly material: RawShaderMaterial;
  private readonly geometry = new SphereGeometry(BALL_RADIUS, 36, 24);
  private readonly mesh: Mesh;
  private readonly turn = new Quaternion();
  private readonly at = new Vector3();

  constructor(printer: Printer) {
    const share = printer.uniforms;
    this.uniforms = {
      uFrame: share.uFrame as Uniforms[string], uLens: share.uLens as Uniforms[string], uHull: share.uHull as Uniforms[string], uLine: share.uLine as Uniforms[string],
      uBall: { value: new Matrix4() }, uRadius: { value: BALL_RADIUS }, uLeather: { value: new Vector3(0.91, 0.45, 0.17) },
    };
    this.material = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: this.uniforms });
    this.mesh = printer.add(this.geometry, this.material);
  }

  hold(ball: Rig["ball"]): void {
    this.mesh.visible = ball !== null;
    if (!ball) return;
    this.turn.set(...(ball.turn as [number, number, number, number]));
    (this.uniforms.uBall?.value as Matrix4).makeRotationFromQuaternion(this.turn).setPosition(this.at.set(...(ball.at as [number, number, number])));
  }

  dispose(): void { this.geometry.dispose(); this.material.dispose(); }
}
