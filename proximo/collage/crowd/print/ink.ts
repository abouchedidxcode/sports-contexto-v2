import { FOLD } from "../fold";
import { TABLE } from "./sheet";
import { FAR, HALF, RIM } from "./table";

/** Quads for one person, in the order they are printed within a row: paper edge and shadow, black paper, then head and body. */
export const PARTS = 6;

const number = (value: number): string => value.toFixed(4);

/** Puts a picture from the sheet on its seat. Everything a person does comes from two small tables, so nothing is moved on the processor side. */
export const VERTEX = /* glsl */ `
precision highp sampler2D;
attribute vec2 seat;        // person, part
uniform sampler2D uCells;   // three texels a picture
uniform sampler2D uFolk;    // who sits there: four texels a person, written once a round
uniform sampler2D uAct;     // what they do now: three texels a person, written once a held pose. A picture below zero is no picture
varying vec2 vAt;           // on the sheet, in pixels
varying vec2 vTint;         // from a place on the sheet to the same place on the colour tile
varying vec4 vBox;          // the picture on the sheet
varying vec2 vDots;         // place on the row's paper, in world units
varying vec4 vInk;          // cloth tone, cloth plate, hat plate, skin tone
varying vec4 vMood;         // light, glow, flash, height above the seat
varying vec3 vPart;         // part, 1 for heads, size of the dots
${FOLD}
/* Black below the picture, so nobody ends above the card in front of them. */
const float LEGS = 0.25;
mat2 turnBy(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
void main() {
  int who = int(seat.x + 0.5), part = int(seat.y + 0.5);
  vec4 feet = texelFetch(uFolk, ivec2(0, who), 0), stand = texelFetch(uFolk, ivec2(1, who), 0), more = texelFetch(uFolk, ivec2(3, who), 0);
  vec4 now = texelFetch(uAct, ivec2(0, who), 0), way = texelFetch(uAct, ivec2(1, who), 0), pin = texelFetch(uAct, ivec2(2, who), 0);
  bool head = part < 4 ? (part == 1 || part == 3) : ((part == 4) == (now.z > 0.5));
  float which = head ? now.y : now.x;
  if (which < -0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  int cell = int(which + 0.5);
  vec4 box = texelFetch(uCells, ivec2(0, cell), 0), place = texelFetch(uCells, ivec2(1, cell), 0), far = texelFetch(uCells, ivec2(2, cell), 0);
  feet.xz += vec2(stand.y, -stand.x) * pin.z;
  float density = far.z;
  bool bench = far.w < 0.5;
  vec2 corner = position.xy;
  vec2 size = box.zw / density, low = place.xy, at;
  if (part < 4) {
    size += ${number(FAR.margin * 2)};
    low -= ${number(FAR.margin)};
    at = low + corner * size;
    vAt = far.xy + vec2(corner.x, 1.0 - corner.y) * size * ${number(FAR.density)};
    vBox = vec4(far.xy + 0.5, far.xy + size * ${number(FAR.density)} - 0.5);
    vTint = vec2(0.0);
  } else {
    at = low + corner * size;
    vAt = box.xy + vec2(corner.x, 1.0 - corner.y) * box.zw;
    vBox = vec4(box.xy + 0.5, box.xy + box.zw - 0.5);
    vTint = place.z > 0.0 ? place.zw - box.xy / ${number(HALF)} : vec2(-9999.0);
  }
  /* Whoever is off the bench still has legs down there, in the dark. */
  float hop = now.w / stand.w;
  vMood = vec4(more.x, way.y, way.z, !head && bench ? at.y - 0.3 : 1.0);
  float legs = max(hop, 0.0) + LEGS;
  if (!head && bench && corner.y < 0.5) { at.y -= legs; vMood.w -= legs; vAt.y += legs * (part < 4 ? ${number(FAR.density)} : density); }
  if (head) at = turnBy(way.w) * at + pin.xy;
  vDots = vec2(dot(feet.xz, vec2(stand.y, -stand.x)) + at.x * stand.w, feet.y + at.y * stand.w);
  float waist = far.w > 1.5 ? 0.0 : 0.4;
  at = turnBy(way.x) * (at - vec2(0.0, waist)) + vec2(0.0, waist + hop);
  at = at * stand.w + vec2(0.0, more.w);
  float angle = rowAngle(feet.w);
  vec3 p = feet.xyz + vec3(cos(stand.z), 0.0, -sin(stand.z)) * at.x + vec3(stand.x * cos(angle), sin(angle), stand.y * cos(angle)) * at.y;
  vInk = texelFetch(uFolk, ivec2(2, who), 0);
  vPart = vec3(seat.y, head ? 1.0 : 0.0, more.y);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0);
}`;

/**
 * A dark newspaper photograph. Black paper first, over it a middle tone and a light one through the same screen, so people come out of the dark
 * only where the lamp from the upper left hits them. A few shirts are printed in the colours of the round.
 */
export const fragmentOf = (glsl: string): string => /* glsl */ `
${glsl}
uniform sampler2D uSheet;
uniform vec3 uSpot1;
uniform vec3 uSpot2;
uniform vec3 uCream;
uniform vec3 uNews;
uniform float uPitch;
varying vec2 vAt;
varying vec2 vTint;
varying vec4 vBox;
varying vec2 vDots;
varying vec4 vInk;
varying vec4 vMood;
varying vec3 vPart;
const vec2 SHEET = vec2(${number(TABLE.width)}, ${number(TABLE.height)});

vec3 plateOf(float which, vec3 plain) { return which < 0.5 ? plain : which < 1.5 ? uSpot1 : which < 2.5 ? uSpot2 : uCream; }

void main() {
  pkTouch(vDots);
  vec2 spot = clamp(vAt, vBox.xy, vBox.zw);
  float grey = texture2D(uSheet, spot / SHEET).r;
  if (vPart.x < 3.5) {
    float far = (grey - 0.5) * ${number(FAR.reach * 2)};
    float rough = (pkGrain.w - 0.5) * 0.016 + pkGrain.x * 0.004;
    float soft = fwidth(far) * 0.8 + 0.001;
    if (vPart.x < 1.5) {
      float edge = 1.0 - smoothstep(-soft, soft, far - 0.031 - rough);
      vec3 pulp = vec3(0.40, 0.375, 0.34) * (0.55 + 0.9 * pkGrain.w) * (1.0 - vMood.x * 0.4);
      float shade = (1.0 - smoothstep(0.02, 0.115, far)) * 0.62;
      float alpha = mix(shade, 1.0, edge);
      if (alpha < 0.01) discard;
      pkFinish(mix(vec3(0.03, 0.022, 0.018), pulp, edge), alpha);
      return;
    }
    float paper = 1.0 - smoothstep(-soft, soft, far - 0.021 - rough * 0.6);
    if (paper < 0.01) discard;
    pkFinish(pkBlack(0.35) * 0.86, paper);
    return;
  }
  float cover = smoothstep(0.03, ${number(RIM - 0.02)}, grey);
  if (cover < 0.01) discard;
  float tone = max(grey - ${number(RIM)}, 0.0) / ${number(1 - RIM)};
  float light = tone * tone;
  float tint = vTint.x < -9000.0 ? 0.5 : texture2D(uSheet, (vTint + spot / ${number(HALF)}) / SHEET).r;
  float cloth = smoothstep(0.62, 0.86, tint), skin = smoothstep(0.38, 0.14, tint);
  bool head = vPart.y > 0.5;
  float hue = head ? vInk.z : vInk.y;
  light *= mix(1.0, head ? 1.0 : vInk.x, cloth) * mix(1.0, vInk.w, skin);
  light *= mix(vMood.x, 1.0, vMood.y * 0.8) * (1.0 + vMood.y * 0.55) * smoothstep(0.0, 0.16, vMood.w);
  float seen = sqrt(light);
  float bare = head ? 1.0 - cloth : skin;
  vec3 plain = mix(uNews * vec3(0.72, 0.73, 0.76), uCream * vec3(0.90, 0.85, 0.79), bare);
  vec3 bright = mix(plain, plateOf(hue, plain) * 0.94, cloth) * (0.80 + 0.2 * vMood.y);
  vec3 middle = mix(bright * vec3(0.44, 0.43, 0.44), bright * 0.56, cloth * step(0.5, hue));
  vec3 print = pkScreenHeld(pkInk(bright, bright, 1.0), middle, 1.0 - smoothstep(0.44, 0.9, seen), vDots, uPitch * vPart.z, 0.18);
  print = pkScreenHeld(print, pkBlack(0.3) * 0.82, 1.0 - smoothstep(0.1, 0.55, seen), vDots, uPitch * vPart.z, 0.12);
  print = mix(print, vec3(1.0, 0.98, 0.92), vMood.z * smoothstep(0.75, 0.95, tone) * (1.0 - cloth));
  pkFinish(print, cover);
}`;
