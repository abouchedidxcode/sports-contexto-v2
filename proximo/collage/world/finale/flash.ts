import { Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { rgb } from "../print/colour";

/** The light of the camera: the whole picture as pale as fresh paper, for a single drawing. It lies on the screen, not in the court. */
export interface Flash { readonly mesh: Mesh; show(light: number): void; tint(css: string): void; dispose(): void }

export function createFlash(): Flash {
  const uniforms = { uTint: { value: new Vector3(1, 1, 1) }, uLight: { value: 0 } };
  const material = new ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: "void main() { gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }",
    fragmentShader: "uniform vec3 uTint; uniform float uLight; void main() { gl_FragColor = vec4(uTint, uLight); }",
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1000;
  mesh.visible = false;
  return {
    mesh,
    show(light) { uniforms.uLight.value = light; mesh.visible = light > 0; },
    tint(css) { uniforms.uTint.value.set(...rgb(css)); },
    dispose() { mesh.geometry.dispose(); material.dispose(); mesh.removeFromParent(); },
  };
}
