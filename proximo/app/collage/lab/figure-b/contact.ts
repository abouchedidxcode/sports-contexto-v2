import { DoubleSide, Mesh, ShaderMaterial, Vector3 } from "three";
import type { Rig } from "@/collage/contract/figure";
import { BALL_RADIUS, girthOf } from "@/collage/moves/bones";
import { hand } from "@/collage/figure-b/hands";
import { Loft } from "@/collage/figure-b/loft";

/** A holdout matte for fingers that curl around the near side of the lab ball.
 * Only writes depth. All visible hand pixels are the original paper plate. */
export class Contact {
  private readonly hands = new Loft();
  private readonly centre = new Vector3();
  readonly mesh = new Mesh(
    this.hands.geometry,
    new ShaderMaterial({
      colorWrite: false,
      side: DoubleSide,
      uniforms: { centre: { value: this.centre }, radius: { value: BALL_RADIUS } },
      vertexShader: `
      uniform vec3 centre;
      varying vec3 offset;
      void main(){
        offset=position-centre;
        gl_Position=projectionMatrix*viewMatrix*vec4(position.xy,.034,1.);
      }`,
      fragmentShader: `
      varying vec3 offset;
      uniform float radius;
      void main(){
        float d=radius*radius-dot(offset.xy,offset.xy);
        if(offset.z<sqrt(max(0.,d))-.026) discard;
        gl_FragColor=vec4(1.);
      }`,
    }),
  );

  constructor() {
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  set(rig: Rig): void {
    if (!rig.ball) return;
    this.centre.set(...rig.ball.at);
    const g = girthOf(rig.bones);
    this.hands.clear();
    for (const side of ["L", "R"] as const) hand(this.hands, rig, side, g.wrist);
    this.hands.finish();
  }
  dispose(): void {
    this.hands.geometry.dispose();
    this.mesh.material.dispose();
  }
}
