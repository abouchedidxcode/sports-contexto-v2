import { DoubleSide, GLSL3, Mesh, OrthographicCamera, RawShaderMaterial, Scene, type Vector4, type WebGLRenderer } from "three";
import type { Bones } from "../../contract";
import { Flesh } from "../body/flesh";
import { tubeGeometry } from "../body/mesh";
import { planFor } from "../body/plan";
import { Rings } from "../body/rings";
import { Skeleton } from "../body/skeleton";
import { Skin } from "../body/skin";
import { TUBE_VERTEX } from "../print/tubes.glsl";
import { plateUniforms } from "../print/printer";
import { CLAY_FRAGMENT } from "./clay.glsl";
import { bendRig, type Bend } from "./bend";

/** Bodies in clay, to judge the sculpture before anything is printed on it. */
export function clay(renderer: WebGLRenderer, shots: readonly { bones: Bones; bend: Bend; spin?: number; view?: readonly [number, number, number, number] }[], width: number, height: number): void {
  const plan = planFor(2);
  const geometry = tubeGeometry(plan);
  const flesh = new Flesh(); const rings = new Rings(plan.total);
  const skeleton = new Skeleton(); const skin = new Skin();
  const material = new RawShaderMaterial({
    glslVersion: GLSL3, vertexShader: TUBE_VERTEX, fragmentShader: CLAY_FRAGMENT, side: DoubleSide,
    uniforms: { ...plateUniforms(flesh.texture, rings.texture), uDressed: { value: 0 } },
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new Scene(); scene.add(mesh);
  const camera = new OrthographicCamera();
  renderer.setSize(width, height, false);
  renderer.setClearColor(0x1b1917, 1);
  renderer.setScissorTest(true);
  const cell = width / shots.length;
  shots.forEach((shot, i) => {
    const bend: Bend = shot.spin ? { ...shot.bend, turns: { ...shot.bend.turns, hips: [shot.bend.turns.hips?.[0] ?? 0, (shot.bend.turns.hips?.[1] ?? 0) + shot.spin, shot.bend.turns.hips?.[2] ?? 0] } } : shot.bend;
    const rig = bendRig(shot.bones, bend);
    skeleton.pose(rig);
    flesh.begin();
    skin.flesh(flesh, skeleton, rig);
    skin.rings(rings, plan, skeleton, rig);
    flesh.upload(); rings.upload();
    const [x, y, wide] = shot.view ?? [-0.95, -0.1, 1.9];
    const tall = (wide * height) / cell;
    (material.uniforms.uFrame?.value as Vector4).set(x, y, 1 / wide, 1 / tall);
    renderer.setViewport(i * cell / renderer.getPixelRatio(), 0, cell / renderer.getPixelRatio(), height / renderer.getPixelRatio());
    renderer.setScissor(i * cell / renderer.getPixelRatio(), 0, cell / renderer.getPixelRatio(), height / renderer.getPixelRatio());
    renderer.clear();
    renderer.render(scene, camera);
  });
}
