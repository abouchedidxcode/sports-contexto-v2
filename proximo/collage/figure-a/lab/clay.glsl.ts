export const CLAY_FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
in vec3 vPlace;
in vec3 vNormal;
in vec4 vSpot;
in vec2 vNote;
flat in int vPart;
uniform float uDressed;
out vec4 outColour;
void main() {
  if (uDressed < 0.5 && vPart % 16 >= 7) discard;
  vec3 n = normalize(vNormal);
  float key = dot(n, normalize(vec3(-0.55, 0.62, 0.56)));
  float tone = 0.12 + 0.88 * smoothstep(-0.35, 0.95, key);
  tone *= mix(0.55, 1.0, vSpot.w);
  outColour = vec4(vec3(0.92, 0.84, 0.74) * tone, 1.0);
}
`;
