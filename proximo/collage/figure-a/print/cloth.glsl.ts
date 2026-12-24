import { BODY_LINES } from "./lines.glsl";
import { CREASES, PLATES } from "./plates.glsl";

/** Skin, jersey, shorts, socks: everything that is spun on rings. Seams, hems, stripes and lettering are measured in metres on the body. */
export const CLOTH_FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
in vec3 vPlace;
in vec3 vNormal;
in vec4 vSpot;
in vec2 vNote;
flat in int vPart;
uniform vec4 uLens;
uniform vec3 uSkin; uniform vec3 uJersey; uniform vec3 uTrim; uniform vec3 uPiping; uniform vec3 uSock; uniform vec3 uPaper;
uniform vec4 uNeck;      /* half width, depth in front, depth behind, how pointed */
uniform vec4 uStrap[2];  /* edge of the strap, height of the arm hole's middle, its lowest point, share of trim */
uniform mat4 uChest;     /* figure space to chest */
uniform vec4 uChestSize; /* height of the neck base, letter height, letter middle, muscle unit */
uniform vec4 uTrims;     /* jersey edge, hem band, side stripe, waistband */
uniform vec4 uLegs;      /* length of both trouser legs, vent, belt */
uniform vec4 uBelt;      /* the way up at the hips, and where the shorts end on top */
uniform ivec2 uFolds;
uniform sampler2D uLetters;
uniform float uLettered;
uniform vec4 uLetter;    /* colour, 1 when the outline is ink and 0 when it is bare paper */
uniform float uLine;
uniform vec4 uSockRib;   /* stripes, slouch, 1 with a shirt under the jersey, how far the letters turn towards the reader */
uniform vec4 uGear;      /* wristbands, arm sleeve (1 left, 2 right), knee pads, tights */
uniform vec3 uBand; uniform vec3 uSleeve;
${PLATES}
${CREASES}
${BODY_LINES}
float neckHole(vec2 p, float deep) {
  float round2 = mix(2.1, 1.12, uNeck.w);
  float down = max(uChestSize.x + 0.03 - p.y, 0.0) / (deep + 0.03);
  return pow(pow(abs(p.x) / uNeck.x, round2) + pow(down, round2), 1.0 / round2) - 1.0;
}
float armHole(vec2 p, vec4 strap) {
  vec2 middle = vec2(strap.x + 0.15, strap.y);
  vec2 size = vec2(0.15, strap.y - strap.z);
  vec2 q = vec2(min(p.x - middle.x, 0.0), min(p.y - middle.y, 0.0) + max(p.y - middle.y, 0.0) * 0.25) / size;
  return pow(pow(abs(q.x), 2.3) + pow(abs(q.y), 2.3), 1.0 / 2.3) - 1.0;
}
/** Metres to the nearest edge of the jersey, negative where there is none. */
float jerseyEdge(vec3 q) {
  float deep = q.z > 0.0 ? uNeck.y : uNeck.z;
  const float e = 0.002;
  float n0 = neckHole(q.xy, deep);
  float neck = n0 * e / max(length(vec2(neckHole(q.xy + vec2(e, 0.0), deep), neckHole(q.xy + vec2(0.0, e), deep)) - n0), 1e-5);
  vec4 strap = q.x > 0.0 ? uStrap[0] : uStrap[1];
  vec2 side = vec2(abs(q.x), q.y);
  float a0 = armHole(side, strap);
  float arm = a0 * e / max(length(vec2(armHole(side + vec2(e, 0.0), strap), armHole(side + vec2(0.0, e), strap)) - a0), 1e-5);
  return min(neck, arm);
}
void main() {
  int part = vPart % 16;
  float pixel = uLens.w;
  float line = uLine;
  vec3 n = normalize(vNormal);
  bool inside = !gl_FrontFacing;
  float open = vSpot.w;
  float ink = 0.0; float unit = uChestSize.w;
  if (part <= 6) {
    vec3 colour = uSkin; float skin = 1.0; float garment = SKIN;
    ink = smoothstep(0.16, 0.03, open) * (part == 5 || part == 6 ? 0.0 : 0.9);
    if (part == 4 && vNote.y > 0.0) {
      colour = uSock; skin = 0.0; garment = SOCKS;
      float ribs = smoothstep(0.62, 0.9, sin(vSpot.z * 6.2831853 * 26.0)) * 0.5;
      ink = max(stroke(vNote.y, line * 0.7, pixel), 0.0);
      if (uSockRib.x > 0.5) {
        float s = vNote.y / uChestSize.w;
        float band = (s - 0.014) / 0.0165;
        if (band > 0.0 && band < uSockRib.x * 2.0 - 1.0 && mod(floor(band), 2.0) < 0.5) colour = uTrim;
        else if (uSockRib.x > 2.5 && band > 1.0 && band < 2.0) colour = uJersey;
      }
      leave(colour, skin, n, garment, ink, vPlace.z, open, ribs * 0.12);
      return;
    }
    if (part == 4) ink = max(ink, stroke(vNote.y, line * 0.7, pixel) * step(-0.02, vNote.y));
    float turn = vSpot.z > 0.5 ? vSpot.z - 1.0 : vSpot.z;
    if (uHull.x <= 0.0) {
      if (part == 4) ink = max(ink, kneeLines(turn, vNote.x, line, pixel, unit));
      if (part == 1) ink = max(ink, elbowLines(turn, vNote.x, line, pixel, unit));
      if (part == 3) ink = max(ink, knuckleLines(turn, vNote.x, vNote.y, line, pixel));
    }
    /* Things worn over the skin. Every one is a stretch of the limb: negative inside, measured in metres. */
    float worn = 1.0; float bend = vNote.x; float rib = 0.0;
    if (part == 1) {
      float up = vNote.y;
      bool sleeved = uGear.y > 0.5 && (vPart >= 16) == (uGear.y > 1.5);
      if (sleeved) { worn = max(0.012 * unit - up, -0.17 * unit - bend); colour = uSleeve; garment = SOCKS; }
      float band = uGear.x > 0.5 ? abs(up - 0.046 * unit) - 0.029 * unit : 1.0;
      if (band < 0.0 || (!sleeved && uGear.x > 0.5)) { worn = band; colour = uBand; garment = BANDS; rib = smoothstep(0.2, 0.9, sin(up / unit * 900.0)) * 0.12; }
      if (uSockRib.z > 0.5 && bend < 0.0 && !sleeved) { worn = bend + 0.12 * unit; colour = uJersey; garment = JERSEY; }
    } else if (part == 4 && (uGear.z > 0.5 || uGear.w > 0.5)) {
      worn = uGear.w > 0.5 ? max(-0.2 * unit - bend, vNote.y) : abs(bend) - 0.078 * unit; colour = uSleeve; garment = SOCKS;
    } else if (part == 5 && uSockRib.z > 0.5) { worn = -1.0; colour = uJersey; garment = JERSEY; }
    if (worn < 0.0) { ink = stroke(worn, line * 0.7, pixel); skin = 0.0; } else { colour = uSkin; garment = SKIN; rib = 0.0; ink = max(ink, stroke(worn, line * 0.7, pixel)); }
    leave(colour, skin, n, garment, ink, vPlace.z, open, rib);
    return;
  }
  if (part == 7) {
    vec3 q = (uChest * vec4(vPlace, 1.0)).xyz;
    float edge = vSpot.y > 0.3 || q.y > 0.0 ? jerseyEdge(q) : 1.0;
    if (edge < 0.0) discard;
    vec3 colour = uJersey; float lit = 0.0;
    /* The side panel starts at the hips and turns with the chest on its way up. */
    float turn = atan(-q.z, q.x) / 6.2831853 - vSpot.z; turn -= floor(turn + 0.5);
    float seam = fract(vSpot.z + turn * smoothstep(0.04, 0.5, vSpot.y));
    float around = min(abs(seam - 0.5), min(seam, 1.0 - seam)) * 1.05;
    float panel = uTrims.z * 0.55;
    if (panel > 0.0 && around < panel) { colour = uTrim; }
    if (panel > 0.0) ink = max(ink, stroke(around - panel, line * 0.4, pixel));
    if (edge < uTrims.x) colour = uTrim;
    ink = max(ink, stroke(edge - uTrims.x, line * 0.42, pixel));
    if (uHull.x <= 0.0) ink = max(ink, 1.0 - smoothstep(line * 0.62, line * 0.62 + pixel, edge));
    crease(n, ink, vPlace, 0, uFolds.x, line * 0.95, pixel);
    if (uLettered > 0.5 && q.z > 0.0) {
      float round2 = 0.17 * uChestSize.w;
      vec2 at = vec2((atan(q.x, q.z + 0.05 * uChestSize.w) - uSockRib.w) * round2, q.y - uChestSize.z) / uChestSize.y;
      vec2 spot = vec2(at.x / 2.56 + 0.5, at.y + 0.5);
      if (spot.x > 0.0 && spot.x < 1.0 && spot.y > 0.0 && spot.y < 1.0) {
        vec2 mark = texture(uLetters, spot).rg;
        /* Edges as soft as one pixel of the plate, whatever the size. */
        float whole = max(mark.r, mark.g); vec2 soft = vec2(fwidth(whole), fwidth(mark.g)) * 0.75 + 0.02;
        float body = smoothstep(0.5 - soft.x, 0.5 + soft.x, whole); float rim = smoothstep(0.5 - soft.y, 0.5 + soft.y, mark.g);
        colour = mix(colour, mix(uLetter.rgb, uPaper, rim * (1.0 - uLetter.w)), body);
        ink = mix(ink, rim * uLetter.w, body);
        lit = -0.85 * body;
      }
    }
    if (inside) { n = -n; leave(uJersey * 0.3, 0.0, n, JERSEY, 0.0, vPlace.z, 0.0, 0.8); return; }
    leave(colour, 0.0, n, JERSEY, ink, vPlace.z, open, lit);
    return;
  }
  /* Shorts */
  float leg = vPart >= 16 ? uLegs.y : uLegs.x;
  float outside = vPart >= 16 ? abs(vSpot.z - 0.5) : min(vSpot.z, 1.0 - vSpot.z);
  float seam = outside * 0.78 * uChestSize.w;
  float left = leg - vSpot.x;
  if (uLegs.z > 0.0) left -= uLegs.z * exp(-pow(outside / 0.07, 2.0));
  /* A lifted thigh may be higher than the belt, so only the cloth near the waist is cut off there. */
  float waist = uBelt.w - dot(vPlace, uBelt.xyz); bool high = vNote.y < 0.2;
  if (high && waist < -0.034 * uChestSize.w) discard;
  bool lining = vNote.y > 1.02 || inside || left < 0.0;
  if (left < -0.001 && uLegs.z > 0.0 && vNote.y <= 1.0) discard;
  if (lining && vNote.y > 1.0) { leave(uJersey * 0.4, 0.0, -n, SHORTS, 0.0, vPlace.z, 0.0, 1.0); return; }
  vec3 colour = uJersey;
  float stripe = uTrims.z;
  if (seam < stripe) colour = uTrim;
  if (seam < stripe && seam > stripe * 0.72) colour = uPiping;
  ink = max(ink, stroke(seam - stripe, line * 0.42, pixel));
  if (left < uTrims.y) colour = uTrim;
  if (left < uTrims.y * 1.35 && left > uTrims.y) colour = uPiping;
  ink = max(ink, stroke(left - uTrims.y * 1.35, line * 0.38, pixel));
  if (uHull.x <= 0.0) ink = max(ink, 1.0 - smoothstep(line * 0.45, line * 0.45 + pixel, left));
  crease(n, ink, vPlace, uFolds.x, uFolds.y, line, pixel);
  if (high && waist < uTrims.w) {
    colour = uLegs.w > 0.5 ? uTrim : uJersey;
    ink = max(stroke(waist - uTrims.w, line * 0.7, pixel), 0.0);
  } else if (high) {
    float gather = noise(vec2(vSpot.z * 58.0, 1.7));
    float reach = (0.012 + 0.045 * gather * gather) * uChestSize.w;
    float tick = smoothstep(0.72, 0.9, noise(vec2(vSpot.z * 74.0, 9.1)));
    ink = max(ink, tick * (1.0 - smoothstep(reach * 0.6, reach, waist - uTrims.w)));
  }
  leave(colour, 0.0, n, SHORTS, ink, vPlace.z, open, 0.0);
}
`;
