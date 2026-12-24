/** One lamp, high on the left. The far side fills with dots, what turns away inside a shadow is solid ink, and light is printed in dots of its own, finer ones. */
export const LIGHT = /* glsl */ `
uniform vec3 uSun;
uniform mat4 uLamp;
uniform highp sampler2DShadow uShadow;
float reached(vec3 at, vec3 n) {
  vec3 p = (uLamp * vec4(at + n * 0.014 + uSun * 0.01, 1.0)).xyz * 0.5 + 0.5;
  return texture(uShadow, p);
}
/**
 * x: dots, 0 paper to 1 black. y: solid ink. z: how brightly lit, 0 to 1 with a long soft edge. The form is read from the fine normal, big shapes of black from the calm one, so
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
  float lit = smoothstep(0.5, 1.0, dot(normalize(calm + fine * 0.8), uSun));
  return vec3(shade, black, lit * smoothstep(0.35, 0.65, open));
}
/** Light as a printer makes it: fine specks that grow together in the middle and run out at the edge. Where a speck is smaller than a pixel it is a soft tone. */
float specks(vec2 at, float lit) {
  vec2 q = mat2(0.9659, 0.2588, -0.2588, 0.9659) * at / 0.0125;
  float wave = 0.5 + 0.25 * (cos(6.2831853 * q.x) + cos(6.2831853 * q.y));
  float soft = clamp(length(vec2(dFdx(q.x), dFdy(q.x))) * 1.3, 0.03, 1.0);
  float level = mix(1.0 + soft, -soft, lit);
  return mix(smoothstep(level - soft, level + soft, wave), lit, smoothstep(0.3, 0.48, soft));
}
`;
