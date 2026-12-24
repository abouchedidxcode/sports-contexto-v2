import { BEND_BY } from "../press/bend";
import { PK } from "../press/pk";
import { ATLAS_SIDE, HALO_PLACE, HALO_READ } from "./halo";
import { HALO_TONE } from "./order";

/** One bit of the line around a cut, one pixel wide on the screen. Everything about the piece it belongs to comes from a row of a table. */
export const HEM_VERTEX = /* glsl */ `
attribute vec4 ends;
attribute vec4 ways;
attribute float who;
uniform highp sampler2D uTable;
uniform vec2 uPixel;
uniform vec3 pkToLight;
varying float vAway;  // pixels from the cut
varying float vDeep;  // pixels of side wall that show, when it is more than one or two
varying vec4 vMake;   // slope to the light, how much of the wall shows, black paper, loud
varying vec4 vFront;  // colour of the sheet, solid
varying vec4 vSide;   // which way the sheet looks, slack
varying vec3 vWall;
varying vec3 vWorld;
varying vec2 vShade;  // place in the atlas of shadows
varying vec4 vSoft;   // how soft it is there, strength
${BEND_BY}
${HALO_PLACE}
vec4 row(int column) { return texelFetch(uTable, ivec2(column, int(who + 0.5)), 0); }
void main() {
  vec4 make = who < -0.5 ? vec4(0.0) : row(4);
  if (make.y <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  mat4 place = transpose(mat4(row(0), row(1), row(2), vec4(0.0, 0.0, 0.0, 1.0)));
  mat3 turn = mat3(place);
  vec4 bend = row(3);
  vec2 at = mix(ends.xy, ends.zw, position.x);
  vec2 out2 = mix(ways.xy, ways.zw, position.x);
  vec2 side = normalize(vec2(ends.w - ends.y, ends.x - ends.z));
  vec3 up = vec3(0.0, 0.0, 1.0), wall = vec3(side, 0.0), way = vec3(out2, 0.0);
  vec3 near = bendBy(bend, vec3(at, make.x), up);
  vec3 far = bendBy(bend, vec3(at, -make.x), wall);
  bendBy(bend, vec3(at, 0.0), way);
  vec3 world = (place * vec4(near, 1.0)).xyz;
  vec3 gaze = cameraPosition - world;
  float behind = dot(turn * up, gaze) < 0.0 ? 1.0 : 0.0;
  mat4 lens = projectionMatrix * viewMatrix;
  /* A hair nearer than the paper, so the line never fights with it. */
  gaze *= 0.01 / max(length(gaze), 0.01);
  vec4 a = lens * vec4(world + gaze, 1.0);
  vec4 b = lens * vec4((place * vec4(far, 1.0)).xyz + gaze, 1.0);
  vec4 ahead = lens * vec4(world + gaze + turn * way * 0.01, 1.0);
  vec4 aside = lens * vec4(world + gaze + turn * wall * 0.01, 1.0);
  vec2 flat2 = a.xy / a.w;
  vec2 grow = (ahead.xy / ahead.w - flat2) / uPixel;
  vec2 across = (aside.xy / aside.w - flat2) / uPixel;
  across /= max(length(across), 1e-6);
  /* A card has two rims. The one that reaches further out on the screen is the outline. The side wall between them is covered too. */
  float reach = dot((b.xy / b.w - flat2) / uPixel, across);
  float shows = mix(reach, -reach, behind);
  bool deep = shows >= 1.5;
  bool inner = position.y < 0.5;
  bool other = inner && (deep || abs(reach) < 1.5);
  bool useFar = reach > 0.0 ? !other : other;
  vec4 rim = useFar ? b : a;
  float held = inner ? (deep ? -1.0 : -0.5) : 1.0;
  vAway = held - (other ? abs(reach) : 0.0);
  vDeep = deep ? shows : 0.0;
  /* Seen from its edge a sheet has no clear way out, so the step stays short whatever comes out of it. */
  float fine = max(dot(grow, across), 1e-6);
  vec2 move = grow / fine;
  held *= min(1.0, 1.7 / max(length(move), 1e-6));
  rim.xy += move * held * uPixel * rim.w;
  gl_Position = rim;
  vec3 light = normalize(pkToLight * turn);
  vMake = vec4(make.x > 0.0 ? dot(side * 0.5, light.xy) * (1.0 - behind) : 0.0, clamp(shows, 0.0, 1.0), make.w, make.z);
  vec4 sheet = row(5), back = row(6);
  vFront = vec4(mix(sheet.rgb, back.rgb, behind), make.y);
  vSide = vec4(normalize(turn * up) * (1.0 - 2.0 * behind), sheet.w);
  vWall = normalize(turn * wall);
  vWorld = world;
  /* Look past the edge at the plane where the shadow of this very piece lies. */
  vec4 box = row(7), spot = row(8);
  vec3 eye = ((cameraPosition - place[3].xyz) * turn) / max(dot(turn[0], turn[0]), 1e-6);
  vec3 past = vec3(at + out2 * min(0.01 / fine, 0.05) * held, useFar ? -make.x : make.x);
  past += (past - eye) * (-spot.z - past.z) / min(past.z - eye.z, -1e-3);
  vShade = spot.xy + clamp((past.xy + haloFall(light, spot.z) - box.xy) / max(box.zw, vec2(1e-4)), 0.0, 1.0) / float(${ATLAS_SIDE});
  vSoft = vec4(haloSoft(max(box.zw, vec2(1e-4)), spot.z), spot.w * (1.0 - behind));
}`;

export const HEM_FRAGMENT = /* glsl */ `
${PK}
${HALO_READ}
varying vec2 vShade;
varying vec4 vSoft;
varying float vAway;
varying float vDeep;
varying vec4 vMake;
varying vec4 vFront;
varying vec4 vSide;
varying vec3 vWall;
varying vec3 vWorld;
void main() {
  float alpha = clamp(1.0 - vAway, 0.0, 1.0) * vFront.a;
  float wall = vMake.y;
  if (vDeep > 0.0) {
    /* The rim of the sheet itself is softened as well. Between the two rims of a thick card its own print shows. */
    float within = vAway + vDeep;
    wall *= clamp(within + 0.5, 0.0, 1.0);
    alpha *= clamp(within * 2.0 + 2.0, 0.0, 1.0) * (1.0 - smoothstep(1.5, 2.5, min(within, -vAway)));
  }
  if (alpha < 0.01) discard;
  /* The same slope and the same cut core as in the print, without their fibres: nobody sees fibres in one pixel. */
  vec3 sheet = mix(vFront.rgb, mix(vFront.rgb, vec3(1.0), 0.45), clamp(vMake.x * 1.5, 0.0, 0.75)) * (1.0 - clamp(-vMake.x * 1.15, 0.0, 0.62));
  sheet *= mix(0.42, 1.0, pkFacing(normalize(vSide.xyz)));
  vec3 core = vMake.z > 0.5 ? vFront.rgb * 1.9 : mix(vFront.rgb, vec3(0.90, 0.86, 0.78), 0.55) * 0.935;
  core *= mix(0.42, 1.0, pkFacing(normalize(vWall)));
  vec3 tone = mix(sheet, core, wall);
  float shadow = pkCast(vWorld, vSide.w).x * 0.92;
  tone = pkBlend(tone * (1.0 - 0.13 * shadow), tone * 0.20 + vec3(0.022, 0.014, 0.012), shadow * 0.72);
  pkFinishLoud(tone, 1.0, vMake.w);
  /* What shows past the edge already lies in the shadow of this piece. */
  float shade = vSoft.w > 0.0 ? haloAt(vShade, vSoft.xyz) * vSoft.w * (1.0 - alpha) : 0.0;
  gl_FragColor = vec4(gl_FragColor.rgb * alpha + ${HALO_TONE} * shade, alpha + shade);
}`;
