/**
 * A rip through thick paper. The printed skin comes off further in than the paper itself, between them the pulp lies open: lumpy, pale, with a
 * second thin ply here and there. `far` is the distance inside the rip, `calm` 1 for a rip and near 0 for a scissor cut. Alpha is the paper that is left.
 */
export const RIPPED = /* glsl */ `
vec4 ripped(vec3 printed, float far, vec2 at, float width, float calm) {
  float broad = texture2D(pkStock, at * 0.29 + 0.13).a - 0.5;
  float lump = texture2D(pkStock, at.yx * 0.79 + 0.37).a - 0.5;
  float lit = texture2D(pkStock, at.yx * 0.79 + 0.37 + vec2(0.017, -0.017)).a - 0.5;
  float nib = texture2D(pkStock, at * 2.1 + 0.71).a - 0.5;
  float outer = far + (lump * 0.085 + nib * 0.034 + pkGrain.x * 0.007) * calm;
  float inner = far - width + (broad * 0.17 + lump * 0.12 + nib * 0.045 + pkGrain.x * 0.012) * calm;
  float soften = max(fwidth(far), 0.003);
  float keep = clamp(outer / soften + 0.5, 0.0, 1.0);
  float skin = clamp(inner / soften + 0.5, 0.0, 1.0);
  float ply = clamp((inner + width * 0.42 + lit * 0.13) / (soften + 0.01) + 0.5, 0.0, 1.0);
  vec3 pulp = vec3(0.945, 0.935, 0.910) * (0.95 + (lump - lit) * 0.78 + nib * 0.10 + pkGrain.x * 0.035);
  pulp *= mix(0.86, 1.0, smoothstep(0.0, 0.055, outer));
  pulp = mix(pulp, pulp * mix(vec3(1.0), printed, 0.16) * 1.03, ply);
  pulp *= 1.0 - 0.24 * smoothstep(-0.05, 0.0, inner);
  return vec4(mix(clamp(pulp, 0.0, 1.0), printed, skin), keep);
}

/* How far a long rip wanders from its line, about half a unit to either side. \`row\` picks another rip. */
float wander(float along, float row) {
  float slow = texture2D(pkStock, vec2(along * 0.021 + row * 0.37, row * 0.19 + 0.07)).a - 0.5;
  float quick = texture2D(pkStock, vec2(along * 0.083 + row * 0.61, row * 0.43 + 0.31)).a - 0.5;
  return slow * 1.5 + quick * 0.42;
}`;
