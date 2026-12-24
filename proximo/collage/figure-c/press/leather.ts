import { BackSide, DoubleSide, FrontSide, Matrix3, Matrix4, Mesh, Quaternion, SphereGeometry, Vector3, Vector4, type IUniform, type RawShaderMaterial, type Scene, type Side } from "three";
import { BALL_FRAGMENT, BALL_HULL_FRAGMENT, BALL_HULL_VERTEX, BALL_VERTEX } from "../glsl/ball";
import { SHADOW_FRAGMENT } from "../glsl/skin";
import { BALL_RADIUS } from "../solid/girth";
import type { BallPose } from "../solid/grip";
import { tone } from "./dress";

/** The colour of the paper ball in collage/cast, so nobody sees the moment one takes over from the other. */
const ORANGE = "#e9692c";
type Make = (uniforms: Record<string, IUniform>, vertex: string, fragment: string, side: Side, shadow?: boolean) => RawShaderMaterial;

/** A ball that is printed together with the hands that hold it. */
export class Leather {
  private readonly meshes: Mesh[];
  private readonly geometry = new SphereGeometry(1, 48, 32);
  private readonly uniforms = { uBall: { value: new Vector4(0, 0, 0, BALL_RADIUS) }, uTurned: { value: new Matrix3() }, uLeather: { value: new Vector3() } };
  private readonly turn = new Quaternion();
  private readonly matrix = new Matrix4();

  constructor(shared: Record<string, IUniform>, make: Make, scene: Scene, dark: Scene) {
    const all = { ...shared, ...this.uniforms };
    tone(ORANGE, this.uniforms.uLeather.value);
    this.meshes = [
      new Mesh(this.geometry, make(all, BALL_VERTEX, BALL_FRAGMENT, FrontSide)), new Mesh(this.geometry, make(all, BALL_HULL_VERTEX, BALL_HULL_FRAGMENT, BackSide)),
      new Mesh(this.geometry, make(all, BALL_VERTEX, SHADOW_FRAGMENT, DoubleSide, true)),
    ];
    this.meshes.forEach((mesh, index) => { mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; (index === 2 ? dark : scene).add(mesh); });
  }

  put(ball: BallPose | null): void {
    for (const mesh of this.meshes) mesh.visible = ball !== null;
    if (!ball) return;
    this.uniforms.uBall.value.set(ball.at[0], ball.at[1], ball.at[2], BALL_RADIUS);
    this.uniforms.uTurned.value.setFromMatrix4(this.matrix.makeRotationFromQuaternion(this.turn.set(...ball.turn).invert()));
  }

  dispose(): void { this.geometry.dispose(); }
}
