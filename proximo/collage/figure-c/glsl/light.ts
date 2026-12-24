/** One lamp, high on the left. Lit planes stay clean paper, the far side fills with dots, and what turns away inside a shadow is solid ink. */
export const LIGHT = /* glsl */ `
uniform vec3 uSun;
uniform mat4 uLamp;
uniform highp sampler2DShadow uShadow;
float reached(vec3 at, vec3 n) {
  vec3 p = (uLamp * vec4(at + n * 0.014 + uSun * 0.01, 1.0)).xyz * 0.5 + 0.5;
  return texture(uShadow, p);
}
/**
 * x: dots, 0 paper to 1 black. y: solid ink. z: how brightly lit. The form is read from the fine normal, big shapes of black from the calm one, so
 * a crease never breaks them up. Dots begin where the light on the form falls under start.
 */
vec3 tones(vec3 fine, vec3 calm, vec3 at, float start, float dense) {
  float light = dot(fine, uSun);
  float broad = dot(calm, uSun);
  float open = reached(at, calm);
  float form = smoothstep(start, start - 0.8, light) * 0.9;
  float thrown = (1.0 - open) * mix(0.36, 0.72, smoothstep(0.6, 0.0, broad));
  float shade = max(form, thrown) * dense;
  float black = max(smoothstep(-0.5, -0.57, broad), (1.0 - open) * smoothstep(0.17, 0.07, broad));
  /* Flat steps with clean edges, as a printer cuts them. */
  float lit = smoothstep(0.7, 0.73, broad) * 0.6 + smoothstep(0.9, 0.92, broad) * 0.4;
  return vec3(shade, black, lit * smoothstep(0.35, 0.65, open));
}
`;
