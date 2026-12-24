import type { Bones, Look, Rig } from "../contract/figure";
import { girthOf, type Girth } from "../moves/bones";
import { clamp, frame, hump, Loft, mix, rotate, Surface, v } from "./loft";

/** A crease has a narrow trough with a much broader bank on the slack side. */
export function pleat(distance: number, width: number): number {
  const u = distance / width;
  return 0.53 * hump((u + 0.92) * 0.68) - hump(u);
}

/** The neck, trapezius and the jersey share rings. The neck and arm openings are dye masks
 * on this continuous surface so the fabric can move up with one raised shoulder. */
export function neckRadius(bones: Bones): number {
  // Cast fits this measurement from the head book before the first pose.
  return girthOf(bones).neck;
}

export function jersey(mesh: Loft, rig: Rig, look: Look, g: Girth): void {
  const { at, bones, turn } = rig;
  const top = v(at.neck),
    waist = v(at.waist),
    chest = v(at.chest),
    chin = v(at.head);
  const span = bones.shoulders,
    neck = neckRadius(bones);
  const high = rotate(turn.chest, 0, 0, 1),
    low = rotate(turn.hips, 0, 0, 1);

  // Cast fits the transverse diameter from the photo. Looking down the throat
  // the depth is limited by the ribcage, even when the photo includes trapezius.
  const neckDepth = Math.min(neck, g.chestDeep * 0.59);
  const neckAxes = frame(chin, top, high);
  const shoulder = v(at.shoulderL).sub(v(at.shoulderR)).normalize();
  const trunk = frame(top, waist, high);
  const acromion = (side: "L" | "R"): readonly [number, number, number] => {
    const delta = v(at[`shoulder${side}`]).sub(top);
    return [delta.dot(trunk.x), delta.dot(trunk.y) - g.shoulder * 0.932, delta.dot(trunk.z)];
  };
  const shoulderL = acromion("L"),
    shoulderR = acromion("R");
  const twist = low.dot(shoulder);
  const left = clamp(0.44 + (at.elbowL[1] - at.shoulderL[1]) / bones.upperArm);
  const right = clamp(0.44 + (at.elbowR[1] - at.shoulderR[1]) / bones.upperArm);
  const pull = (left - right) * 0.077 + twist * 0.1;
  mesh.tension = pull;
  const loose = look.cut === "baggy" ? 1 : look.cut === "loose" ? 0.76 : look.cut === "slim" ? 0.25 : 0.08;
  const mid = bones.chest / (bones.chest + bones.spine);
  const bulge = chest.clone().sub(top.clone().lerp(waist, mid));
  mesh.begin(48, Surface.Shirt);
  for (const [t, w, d] of [
    [1.03, 0.01, 0.01],
    [1, 1.01, 0.94],
    [0.68, 1.035, 0.95],
    [0.43, 1.018, 1],
    [0.19, 1.053, 1.07],
  ] as const) {
    const start = top.clone().lerp(chin, t);
    mesh.ring(start, neckAxes, neck * w, neckDepth * d, -t * 0.32, (_x, z, a, p): void => {
      p.z += neckDepth * 0.105 * hump((Math.abs(a) - 0.46 - t * 0.63) * 3) * z;
    });
  }
  const rows = mesh.detail === "hero" ? 40 : mesh.detail === "court" ? 32 : 24;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const yAxis = frame(top, waist, high.clone().lerp(low, t * t));
    const centre = top
      .clone()
      .lerp(waist, t)
      .addScaledVector(bulge, hump((t - mid) * 1.8));
    const chestVolume = hump((t - 0.31) * 1.91);
    const taper = clamp((t - 0.35) / 0.49);
    const bunch = hump((t - 0.87) / 0.15);
    const volume = 1 + 0.048 * loose;
    let w =
      mix(g.chestWide, g.waistWide, taper) * volume * (1 - 0.064 * (1 - loose) * hump((t - 0.16) * 3.65)) +
      0.011 * chestVolume +
      (0.011 + 0.012 * loose) * bunch;
    let d = mix(g.chestDeep, g.waistDeep, taper) * volume + 0.014 * chestVolume + (0.009 + 0.011 * loose) * bunch;
    const neckRow = Math.round(t * 40);
    if (neckRow < 5) {
      w = Math.max(neck * 1.069, w * ([0.61, 0.81, 0.933, 0.986, 1] as const)[neckRow]!);
      d *= ([0.702, 0.794, 0.862, 0.93, 0.974] as const)[neckRow]!;
    }
    mesh.ring(centre, yAxis, w, d, t, (x, z, a, p): void => {
      const lateral = Math.abs(x);
      const rise = x > 0 ? left : right;
      const upper = hump(t * 2.27);
      const cap = x > 0 ? shoulderL : shoulderR;
      const reach = upper * clamp((lateral - 0.16) * 1.29);
      p.y += reach * (cap[1] - 0.042 * span + 0.026 * span * x * x) - span * 0.029 * hump((lateral - 0.494) * 2.15) * upper;
      p.z += cap[2] * reach;
      p.x += reach * (cap[0] - (x > 0 ? 0.5 : -0.5) * span);
      p.y -= span * 0.039 * rise * x * x * hump((t - 0.262) * 4.26);
      p.y += span * 0.019 * bunch * Math.sin(3 * a + 5 * t);
      const collarbone = hump((t - 0.09 + 0.059 * lateral) * 24) * hump((lateral - 0.37) * 2.04);
      const pectoral = hump((x > 0 ? x - 0.44 : x + 0.44) * 2) * hump((t - 0.35 + 0.07 * lateral) * 4);
      p.z += span * z * (0.019 * collarbone + 0.035 * pectoral - 0.009 * hump(x * 13) * chestVolume) * Math.max(0, z);
      // From armpit to waistband, change direction with shoulder pull and twist through the spine.
      const ttl = t + x * pull;
      const sweep = hump((x + 0.35) * 1.19);
      const creases =
        0.038 * pleat(ttl - 0.73 + 0.19 * x + 0.14 * x * x, 0.047) * sweep +
        0.047 * pleat(ttl - 0.88 + 0.19 * x * x - 0.082 * x, 0.046) * hump((x - 0.29) * 1.07) +
        0.036 * pleat(ttl - 0.91 - 0.13 * x + 0.05 * x * x, 0.041) * sweep +
        0.019 * pleat(ttl - 0.54 + 0.17 * x, 0.052) * hump((x + 0.81) * 2.45) +
        0.023 * pleat(x - 0.703 - 0.27 * (t - 0.51), 0.102) * hump((t - 0.52) * 3.2) +
        0.016 * pleat(x + 0.68 + 0.314 * (t - 0.35), 0.091) * hump((t - 0.42) * 3.92);
      const flutter = 0.011 * Math.sin(10 * a + 4.56 * t + twist) * bunch;
      const radial = span * ((0.67 + 0.47 * loose) * creases + flutter);
      p.z += z * radial;
      p.x += x * radial;
      p.y += span * hump((t - 0.975) * 16) * 0.02 * (x + 0.7 * z);
    });
  }
  mesh.end();
}
