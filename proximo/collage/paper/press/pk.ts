/**
 * The paper library: every shader on the stage prints with these functions, so all of it looks like one magazine.
 * Everything works in print values (what a designer picks on screen). Call `pkTouch(at)` first, once, with a place on the sheet in world units.
 */
export const PK = /* glsl */ `
uniform sampler2D pkStock;
uniform sampler2D pkTeeth;
uniform float pkBite; // how strong the tooth is on this screen
uniform sampler2D pkSun;
uniform vec4 pkSunArea;
uniform vec4 pkSunSlope;
uniform vec3 pkToLight;
uniform float pkHush;
const vec3 pkInkBlack = vec3(0.090, 0.071, 0.059);

/* The sheet under this pixel. x: fibre, -1 dark to 1 light. y: wear, 0 to 1. z: crease, -1 in shade to 1 in the light. w: soft clumps, 0 to 1. */
vec4 pkGrain;
/*
 * The tooth of the sheet, without which paper looks like plastic. Its grains lie still on the paper but are always about a pixel or two wide, so a
 * floor far away has as much of it as a page in the hand. Two sizes are mixed, so nothing jumps when the camera comes closer.
 */
float pkTooth = 0.0;
float pkTeethAt(vec2 at, float octave) { return textureLod(pkTeeth, at * exp2(-octave) * 0.0039 + fract(octave * vec2(0.618, 0.347)), 0.0).r - 0.5; }
void pkTouch(vec2 at) {
  vec4 a = texture2D(pkStock, at * 0.41667);
  float b = texture2D(pkStock, at.yx * 1.613 + vec2(0.37, 0.11)).r;
  pkGrain = vec4((a.r - 0.5) * 1.5 + (b - 0.5) * 1.2, a.g, (a.b - 0.5) * 2.4, a.a);
  vec2 x = dFdx(at), y = dFdy(at);
  float size = 0.5 * log2(clamp(max(dot(x, x), dot(y, y)), 1e-10, 1e4));
  float octave = floor(size), share = size - octave;
  pkTooth = mix(pkTeethAt(at, octave), pkTeethAt(at, octave + 1.0), share) / sqrt(share * share + (1.0 - share) * (1.0 - share));
}

float pkLuma(vec3 c) { return dot(c, vec3(0.30, 0.55, 0.15)); }
vec3 pkToLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 pkFromLinear(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
/* What the eye makes of two tones too small to see apart: it adds light, not paint. */
vec3 pkBlend(vec3 a, vec3 b, float share) { return sqrt(mix(a * a, b * b, share)); }

/* Bare paper of a colour. crease 0 is a flat sheet, 1 was crumpled and smoothed out. */
vec3 pkPaper(vec3 tint, float crease) {
  float light = 1.0 + pkGrain.x * 0.045 + pkGrain.z * 0.13 * crease + (pkGrain.w - 0.5) * 0.035;
  return tint * light - vec3(0.0, 0.004, 0.012) * (pkGrain.w - 0.35);
}

/* Black construction paper: dull, with folds and scuffs rubbed down to the pale core. worn 0 to 1. */
vec3 pkBlack(float worn) {
  vec3 tone = vec3(0.106, 0.098, 0.090) * (1.0 + pkGrain.x * 0.30 + pkGrain.z * 0.16 * worn + (pkGrain.w - 0.5) * 0.22);
  float rub = pkGrain.y * worn * (0.35 + 0.65 * smoothstep(0.25, 0.7, pkGrain.w));
  return mix(tone, vec3(0.60, 0.575, 0.53), rub * 0.62);
}

/* Lay ink over paper. It keeps its exact colour on average, a little darker where it pooled, a little thin on high fibres. */
vec3 pkInk(vec3 under, vec3 ink, float cover) {
  vec3 wet = ink * (1.0 + pkGrain.x * 0.05 - (pkGrain.w - 0.5) * 0.05 + pkGrain.z * 0.05);
  float dry = smoothstep(0.42, 1.05, pkGrain.x) * 0.30 + pkGrain.y * 0.22;
  return mix(under, mix(wet, under, dry), cover);
}

/*
 * A dot screen: hide cover (0 to 1) of what is under it with ink, as dots pitch apart, set at 45 degrees and fixed to the sheet.
 * Dots too small to draw cleanly fade to the flat tone they stand for, so nothing shimmers. hold keeps that share of the flat tone always,
 * for faces, where the picture counts more than the dots.
 */
vec3 pkScreenHeld(vec3 under, vec3 ink, float cover, vec2 at, float pitch, float hold) {
  cover = clamp(cover, 0.0, 1.0);
  vec2 q = vec2(at.x + at.y, at.y - at.x) * (0.70710678 / pitch);
  vec2 fx = dFdx(q), fy = dFdy(q);
  float pixel = sqrt(max(dot(fx, fx), dot(fy, fy)));
  vec2 turn = 6.2831853 * q;
  float wave = 0.5 * (cos(turn.x) + cos(turn.y));
  vec2 slope = 3.1415927 * sin(turn);
  float edge = 0.6 * length(vec2(dot(slope, fx), dot(slope, fy))) + 0.7 * pixel + 0.03;
  float u = 1.0 - 2.0 * cover;
  float line = u * (0.548 + u * u * (0.703 - 0.257 * u * u)) * (1.0 + edge);
  float dots = smoothstep(line - edge, line + edge, wave);
  return pkBlend(under, ink, mix(dots, cover, max(hold, smoothstep(0.21, 0.36, pixel))));
}
vec3 pkScreen(vec3 under, vec3 ink, float cover, vec2 at, float pitch) { return pkScreenHeld(under, ink, cover, at, pitch, 0.0); }

/* How much of the key light a surface catches. Flat cards and the floor count as fully lit, so their colours come out exact. */
float pkFacing(vec3 n) { return smoothstep(-0.45, 0.24, dot(n, pkToLight)); }

/*
 * Shadow of everything between this point and the sun. x: cast shadow, soft and pale with distance. y: contact, dark where something stands.
 * slack: how much higher a thing must be before it counts. Its shadow grows in slowly from there, the soft edge right behind a sheet is drawn by the halo.
 */
vec2 pkCast(vec3 world, float slack) {
  if (slack > 100.0) return vec2(0.0);
  vec2 uv = (world.xz - pkSunSlope.xy * world.y - pkSunArea.xy) * pkSunArea.z + 0.5;
  vec2 rim = abs(uv - 0.5);
  float inside = 1.0 - smoothstep(0.47, 0.5, max(rim.x, rim.y));
  if (inside <= 0.0) return vec2(0.0);
  vec4 wide = textureLod(pkSun, uv, 4.0);
  float gap = max(wide.g / max(wide.r, 0.004) * pkSunSlope.w - world.y, 0.0);
  float blur = (0.012 + gap * pkSunSlope.z) * pkSunArea.z;
  float level = max(log2(blur * pkSunArea.w), 0.0);
  vec2 o = vec2(blur * 0.62, blur * 0.26);
  vec4 s = 0.25 * (textureLod(pkSun, uv + o.xy, level) + textureLod(pkSun, uv + vec2(-o.y, o.x), level) + textureLod(pkSun, uv - o.xy, level) + textureLod(pkSun, uv + vec2(o.y, -o.x), level));
  float above = s.g / max(s.r, 0.004) * pkSunSlope.w - world.y;
  float thrown = smoothstep(0.06, 0.94, s.r) * smoothstep(slack * 1.6, slack * 5.0 + 0.05, above) * mix(1.0, 0.62, clamp(gap * 0.4, 0.0, 1.0));
  float contact = smoothstep(0.0, 0.42, wide.b) * (1.0 - smoothstep(0.02, 0.3, world.y));
  return vec2(thrown, contact) * inside;
}

/* 1 in the light, 0 in full shadow, soft edge, no dots yet. For floors, pages and walls that cast no shadow themselves. */
float pkLight(vec3 world, vec3 normal) {
  vec2 dark = pkCast(world, 0.004);
  return pkFacing(normal) * (1.0 - dark.x * 0.92) * (1.0 - dark.y * 0.75);
}

/* The printed look of a shaded tone: dots of the same colour in the dark, joined to solid where something touches. at in world units. */
vec3 pkShadeWith(vec3 tone, float light, vec2 at, float pitch) {
  float dark = 1.0 - light;
  vec3 deep = tone * 0.20 + vec3(0.022, 0.014, 0.012);
  return pkScreen(tone * (1.0 - 0.13 * dark), deep, dark * 0.72, at, pitch);
}
vec3 pkShade(vec3 tone, float light, vec2 at) { return pkShadeWith(tone, light, at, 0.075); }

/*
 * The ragged edge of a rip. far: distance from the tear line in world units, positive on the sheet. width: how wide the pale fibre shows.
 * Gives the finished tone, and in alpha how much paper is left here. band 1 is a rip that shows all its fibre, 0 one that hardly shows any.
 */
vec4 pkTornBand(vec3 printed, float far, vec2 at, float width, float band) {
  vec2 p = at * (0.030 / width) * 0.41667;
  float big = texture2D(pkStock, p * 1.7).a;
  float mid = texture2D(pkStock, p.yx * 6.0 + 0.3).a;
  vec2 fine = texture2D(pkStock, p * 11.0 + 0.7).ra;
  float hair = texture2D(pkStock, p.yx * 19.0 + 0.4).r - 0.5;
  /* The line wanders in long waves, with short bites in them and single fibres that stick out. */
  float outer = far + width * ((big - 0.5) * 0.9 + (mid - 0.5) * 0.36 + (fine.y - 0.5) * 0.26 + hair * 0.24);
  float inner = far + width * ((mid - 0.5) * 0.52 - (big - 0.5) * 0.15 + (fine.y - 0.5) * 0.26 + hair * 0.12 - 1.12);
  if (band < 1.0) inner = mix(outer - width * (0.10 + 0.16 * fine.y), inner, band);
  float soften = max(fwidth(far), width * 0.012);
  float keep = clamp(outer / soften + 0.5, 0.0, 1.0);
  float print = clamp(inner / soften + 0.5, 0.0, 1.0);
  /* The core of the sheet: flat, soft, a little grey, with a few rubbed places near the print. */
  float roll = big - texture2D(pkStock, p * 1.7 + vec2(-0.013, 0.017)).a;
  float bump = mid - texture2D(pkStock, p.yx * 6.0 + 0.3 + vec2(0.016, -0.020)).a;
  vec3 pulp = vec3(0.893, 0.889, 0.876) * (1.0 + clamp(roll * 0.34 + bump * 0.17, -0.10, 0.05) + (fine.x - 0.5) * 0.13 + (mid - 0.5) * 0.06);
  float rubbed = smoothstep(0.50, 0.78, big) * smoothstep(-0.95 * width, 0.0, inner) * smoothstep(0.42, 0.75, 1.0 - fine.x);
  pulp *= 1.0 - 0.26 * rubbed;
  pulp *= 1.0 - 0.10 * smoothstep(-0.14 * width, 0.0, inner);
  pulp = mix(pulp, vec3(0.955, 0.952, 0.94), smoothstep(0.22 * width, 0.0, outer) * 0.5);
  return vec4(mix(pulp, printed, print), keep);
}
vec4 pkTorn(vec3 printed, float far, vec2 at, float width) { return pkTornBand(printed, far, at, width, 1.0); }

/* While the stage is hushed everything turns into dark newsprint, except what is loud (1). */
vec3 pkHushed(vec3 tone, float loud) {
  float quiet = pkHush * (1.0 - loud);
  if (quiet <= 0.0) return tone;
  float grey = pkLuma(tone);
  grey = mix(grey, smoothstep(0.02, 0.92, grey), 0.6);
  return mix(tone, vec3(1.0, 0.955, 0.87) * grey * 0.64, quiet);
}

/* The tooth over a finished print: pale specks on black, dark ones on cream, most of it on flat colour. Measured in the approved pictures. */
vec3 pkBitten(vec3 tone) {
  float light = pkLuma(tone);
  float power = mix(0.8, 1.0, smoothstep(0.1, 0.4, light)) * mix(1.0, 0.27, smoothstep(0.76, 0.93, light));
  return tone + pkTooth * (pkTooth < 0.0 ? 0.6 + 0.8 * light : 1.4 - 0.8 * light) * power * pkBite;
}

/* Print value to picture. The last call of every fragment shader. */
void pkFinishLoud(vec3 tone, float alpha, float loud) {
  gl_FragColor = vec4(pkToLinear(clamp(pkBitten(pkHushed(tone, loud)), 0.0, 1.0)), alpha);
  #include <colorspace_fragment>
}
void pkFinish(vec3 tone, float alpha) { pkFinishLoud(tone, alpha, 0.0); }`;
