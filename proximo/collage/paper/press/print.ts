import { HALO_TONE } from "../light/order";
import { BEND } from "./bend";
import { PK } from "./pk";

export const PRINT_VERTEX = /* glsl */ `
attribute vec2 rim;
varying vec2 vUv;
varying vec2 vPaper;
varying vec3 vNormalW;
varying vec3 vWorld;
varying vec2 vRim;
varying float vSlope;
uniform vec3 pkToLight;
uniform vec4 uSize; // width and height of the picture in world units first
${BEND}
void main() {
  vec3 n = normal;
  vec3 p = bendPaper(position, n);
  vUv = uv;
  vPaper = uv * uSize.xy;
  vRim = rim;
  vSlope = dot(normal.xy, (pkToLight * mat3(modelMatrix)).xy);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

/** One shader for every sheet. Plates that are not there are skipped by a branch on a uniform, so nothing ever needs a new program. */
export const PRINT_FRAGMENT = /* glsl */ `
${PK}
uniform sampler2D uInk;
uniform sampler2D uKey;
uniform sampler2D uPhoto;
uniform sampler2D uFlats;
uniform sampler2D uPlate;
uniform vec4 uHas;    // ink, key, photo, figure
uniform vec4 uMore;   // photo is stored as light, sheet has no thickness, how much higher a caster must be, see-through
uniform vec4 uMix;    // news, blackout, slip, lift
uniform vec4 uPress;  // dot pitch, crease, fibre width of rips, stock is black
uniform float uHold;  // share of flat tone that stays in the dots
uniform float uLoud;  // keeps its colours while the stage is hushed
uniform vec4 uSize;   // width, height, how dark its own soft shadow is where a rip is blended into it
uniform vec4 uSeed;   // place on the big sheet, direction of the slip
uniform vec3 uPaper;
uniform vec3 uBack;
uniform vec3 uInkTone;
uniform vec3 uSpot1;
uniform vec3 uSpot2;
uniform vec3 uSpot3;
varying vec2 vUv;
varying vec2 vPaper;
varying vec3 vNormalW;
varying vec3 vWorld;
varying vec2 vRim;
varying float vSlope; // how the pressed edge of the card leans, 1 to the light, -1 away from it, 0 on the flat

/* Newsprint exposure: hard contrast, but every skin tone keeps its features. */
float press(float light, float typical) {
  float gain = mix(1.0, 0.54 / max(typical, 0.13), 0.42);
  return clamp(1.06 - light * gain * 1.22, 0.0, 1.0);
}

void main() {
  vec3 n = normalize(vNormalW);
  float side = floor(vRim.x + 0.5);
  if (!gl_FrontFacing) { if (uMore.y > 0.5) side = side > 2.5 ? 4.0 : 2.0; n = uMore.y > 0.5 ? -n : n; }
  vec2 at = vPaper + uSeed.xy;
  pkTouch(at);
  vec3 bare = uPress.w > 0.5 ? pkBlack(0.9) * (uPaper / vec3(0.106, 0.098, 0.090)) : pkPaper(uPaper, uPress.y);
  vec3 tone = bare;
  vec3 ink = uInkTone;
  vec3 shadeInk = ink;
  float cover = 0.0;
  float line = 0.0;
  float body = 1.0;

  if (side < 0.5 || side == 3.0) {
    vec2 slip = uSeed.zw * uMix.z * 0.022 / uSize.xy;
    if (uHas.w > 0.5) {
      vec4 plate = texture2D(uPlate, vUv);
      vec4 flats = texture2D(uFlats, vUv + slip);
      float filled = texture2D(uPlate, vUv + slip).a;
      float light = pkLuma(flats.rgb);
      float news = uMix.x * flats.a;
      vec3 natural = flats.rgb * mix(1.0, 1.0 - 0.42 * plate.g, flats.a);
      vec3 colour = pkInk(bare, natural, 1.0);
      tone = mix(tone, mix(colour, bare, news), filled);
      float spotShade = plate.g * mix(0.95, 0.42, flats.a);
      float newsShade = press(light * (1.0 - 0.66 * plate.g), light);
      cover = mix(spotShade, newsShade, news) * filled;
      /* Skin in natural colour is shaded with a deep skin tone, as in the photo above it. */
      shadeInk = mix(ink, flats.rgb * 0.32, flats.a * (1.0 - uMix.x));
      line = plate.r;
      body = plate.a;
    }
    if (uHas.y > 0.5) {
      vec3 a = texture2D(uKey, vUv + slip).rgb;
      vec3 b = texture2D(uKey, vUv - slip * 0.6).rgb;
      float skin = a.g * a.b;
      tone = pkInk(tone, uSpot1, a.g * (1.0 - a.b));
      tone = pkInk(tone, uSpot2, b.b * (1.0 - b.g));
      tone = mix(tone, mix(pkInk(bare, uSpot3, 1.0), bare, uMix.x), skin);
      cover = max(cover, press(pkLuma(uSpot3), pkLuma(uSpot3)) * skin * uMix.x);
    }
    if (uHas.z > 0.5) {
      vec4 photo = texture2D(uPhoto, vUv);
      vec4 haze = texture2D(uPhoto, vUv, 3.0);
      vec3 middle = textureLod(uPhoto, vec2(0.5, 0.48), 5.0).rgb;
      if (uMore.x > 0.5) { photo.rgb = pkFromLinear(photo.rgb); haze.rgb = pkFromLinear(haze.rgb); middle = pkFromLinear(middle); }
      float light = pkLuma(photo.rgb);
      float crisp = light + (light - pkLuma(haze.rgb)) * 1.0;
      float news = press(crisp, pkLuma(middle));
      vec3 colour = photo.rgb * (1.0 + pkGrain.x * 0.02) * mix(vec3(1.0), uPaper, 0.25);
      tone = mix(tone, mix(colour, bare, uMix.x), photo.a);
      cover = mix(cover, news * uMix.x, photo.a);
      line *= 1.0 - photo.a;
      body = uHas.w > 0.5 ? max(body, photo.a) : photo.a;
    }
    if (uHas.x > 0.5) line = max(line, 1.0 - texture2D(uInk, vUv).r);
    if (uHas.w + uHas.z < 0.5) body = 1.0;
    if (uMix.y > 0.0) {
      float black = body * uMix.y;
      tone = mix(tone, pkBlack(1.0), black);
      cover *= 1.0 - black;
      line *= 1.0 - black;
    }
    tone = 1.0 - (1.0 - tone) * (1.0 - 0.30 * uMix.w);
  } else if (side == 1.0) {
    float layers = 0.5 + 0.5 * sin(vRim.y * 19.0 + pkGrain.w * 5.0);
    tone = mix(uPaper, vec3(0.90, 0.86, 0.78), 0.55) * (0.90 + 0.07 * layers + pkGrain.x * 0.05);
    if (uPress.w > 0.5) tone = uPaper * 1.9;
  } else {
    /* The back of the page: card, with the front showing through a little. */
    tone = pkPaper(uBack, 0.7);
    if (uHas.w > 0.5) tone *= 1.0 - 0.16 * texture2D(uPlate, vUv, 2.0).r - 0.05 * texture2D(uPlate, vUv, 2.0).a;
    if (uHas.x > 0.5) tone *= 0.88 + 0.12 * texture2D(uInk, vUv, 2.0).r;
  }

  float alpha = 1.0;
  float under = 0.0;
  if (uMore.w > 0.0) {
    /* Tape: fine crepe across the strip, thicker at its edges, and a wrinkle that stands up into the light. */
    float crepe = texture2D(pkStock, vec2(at.x * 2.3, at.y * 0.31)).r - 0.5;
    float waver = (texture2D(pkStock, vec2(vUv.y * 0.10 + uSeed.y, uSeed.x)).a - 0.5) * 0.7;
    float fold = (vUv.x - 0.24 - 0.5 * fract(uSeed.x * 3.7)) * uSize.x / uSize.y - (vUv.y - 0.5) * (fract(uSeed.y * 5.1) - 0.5) * 1.1 - waver;
    float lit = exp(-fold * fold * 900.0);
    float shade = exp(-(fold - 0.055) * (fold - 0.055) * 700.0);
    float rand = smoothstep(0.42, 0.5, abs(vUv.y - 0.5));
    tone = tone * (1.0 + crepe * 0.16 - shade * 0.12) + lit * 0.13;
    alpha = clamp(uMore.w + crepe * 0.16 + lit * 0.2 + rand * 0.10, 0.0, 1.0);
  }
  if (side > 2.5) {
    vec4 torn = pkTorn(mix(tone, ink, line), vRim.y, at, uPress.z);
    tone = torn.rgb;
    alpha *= torn.a;
    line = 0.0;
    /* Between the last fibres one looks at the soft shadow of this very sheet: dark on the side away from the light. */
    under = (1.0 - alpha) * uSize.z * clamp(0.5 + vSlope * 3.4, 0.0, 1.0);
  }

  vec2 dark = pkCast(vWorld, uMore.z);
  if (uMore.z > 0.01) dark.y = 0.0;
  float shadow = 1.0 - (1.0 - dark.x * 0.92) * (1.0 - dark.y * 0.75);
  float turned = pkFacing(n);
  /* Shade in the picture and shadow on the picture share one screen, so two sets of dots never fight. */
  float shadeCover = shadow * 0.72;
  float total = 1.0 - (1.0 - cover) * (1.0 - shadeCover);
  vec3 deep = tone * 0.20 + vec3(0.022, 0.014, 0.012);
  vec3 dotInk = mix(deep, shadeInk, clamp(cover / max(cover + shadeCover, 0.001), 0.0, 1.0));
  tone = pkScreenHeld(tone * (1.0 - 0.13 * shadow), dotInk, total, at, uPress.x, uHold);
  tone = mix(tone, ink, clamp(line * (1.0 - 0.22 * smoothstep(0.25, 0.95, pkGrain.x)), 0.0, 1.0));
  if (side < 0.5 && uMore.y < 0.5) {
    /* Scissors press a slope into the edge of the card. The side towards the light is bare and bright, the other one dark. */
    tone = mix(tone, mix(uPaper, vec3(1.0), 0.45), clamp(vSlope * 1.5, 0.0, 0.75));
    tone *= 1.0 - clamp(-vSlope * 1.15, 0.0, 0.62);
  }
  tone *= mix(0.42, 1.0, turned) * (1.0 + (dot(n, pkToLight) - 0.43) * 0.05);
  if (alpha < 0.02) discard;
  pkFinishLoud(tone, alpha, uLoud);
  if (under > 0.0) gl_FragColor = vec4(mix(${HALO_TONE}, gl_FragColor.rgb, alpha / (alpha + under)), alpha + under);
}`;
