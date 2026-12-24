import type { Cut, Rig } from "../contract/figure";
import type { Girth } from "../moves/bones";
import { clamp, frame, hump, Loft, rotate, Surface, v } from "./loft";
import { pleat } from "./jersey";

export const lengths: Record<Cut, readonly [leg: number, flare: number, band: number, vent: number]> = {
  belted: [0.43, 1.18, 0.048, 0.074],
  short: [0.335, 1.188, 0.033, 0.127],
  loose: [0.832, 1.173, 0.044, 0.169],
  baggy: [1.019, 1.217, 0.052, 0.089],
  slim: [0.688, 1.113, 0.041, 0.129],
};

/** A single waistband above two joined half-patterns. Each begins flat at the centre
 * seam, then opens into a flared cylinder on the axis of that thigh. */
export function shorts(mesh: Loft, rig: Rig, cut: Cut, g: Girth): void {
  const { at, bones, turn } = rig;
  const hips = v(at.hips),
    waist = v(at.waist);
  const pelvis = frame(waist, hips, rotate(turn.hips, 0, 0, 1));
  const [length, flare, band, vent] = lengths[cut];
  const waistband = waist.clone().addScaledVector(pelvis.y, band * 0.193);
  const width = g.waistWide * 1.07,
    depth = g.waistDeep * 1.124;
  mesh.begin(48, Surface.Waist);
  for (const [t, r] of [
    [-0.58, 0.83],
    [-0.18, 1.026],
    [0.03, 1.05],
    [0.13, 1.037],
    [0.8, 1.044],
    [0.925, 1.053],
    [1, 1.036],
    [1.07, 0.988],
  ] as const) {
    mesh.ring(waist.clone().addScaledVector(pelvis.y, band * (t - 0.17)), pelvis, width * r, depth * r, t, (x, z, a, p): void => {
      p.y += band * (0.155 * Math.cos(3 * a + 0.422) - 0.137 * x);
      p.z += z * 0.0012 * Math.sin(a * 29);
    });
  }
  mesh.end();

  for (const side of ["L", "R"] as const) {
    const s = side === "L" ? 1 : -1;
    const hip = v(at[`hip${side}`]),
      knee = v(at[`knee${side}`]);
    const thigh = frame(hip, knee, rotate(turn[`hip${side}`], 0, 0, 1));
    const lift = clamp(1 - pelvis.y.dot(thigh.y));
    const spread = thigh.y.dot(pelvis.x) * s;
    const extension = Math.min(length, 0.98);
    const hem = hip
      .clone()
      .lerp(knee, extension)
      .lerp(v(at[`ankle${side}`]), Math.max(0, length - 0.98));
    const radius = g.thigh * flare * (1 - 0.107 * clamp((bones.mass - 0.45) * 2));
    const point = hip.clone();
    const fullness = flare - 0.95;
    const angle = thigh.x.dot(pelvis.x);
    const sidePull = clamp(spread * 1.3 + lift * 0.49);
    // Slack on the forward leg gathers where the thigh pushes out of the hips.
    const sag = (thigh.y.dot(pelvis.z) * 0.165 + spread * 0.052 + 0.025 * s) * (1 - 0.36 * clamp((0.61 - length) * 3.5));
    mesh.drape[side === "L" ? 0 : 1] = sag;
    const widthLimit = hem.clone().sub(hips).dot(pelvis.x) * s;
    const tight = clamp((radius - widthLimit + 0.023) / radius);
    const pressed = clamp((0.61 - length) * 3.5);
    mesh.begin(40, side === "L" ? Surface.Shorts : Surface.FarShorts, s);
    const rows = mesh.detail === "hero" ? 28 : mesh.detail === "court" ? 22 : 18;
    for (let i = 0; i <= rows + 2; i++) {
      const t = Math.min(1, i / rows);
      const open = clamp((t - 0.14 + 0.131 * sidePull) * 1.52);
      const free = open * open * (3 - 2 * open);
      const low = 1 - free;
      const cutback = i === rows + 1 ? 0.975 : i === rows + 2 ? 0.927 : 1;
      const belly = hump((t - 0.36) * 2.37);
      const hemRoll = hump((t - 1) * 19);
      const w = radius * (0.965 + 0.043 * t + 0.034 * hemRoll) * cutback;
      const d = w * (1.032 - 0.054 * t + 0.059 * pressed);
      const centre = waistband.clone().lerp(hem, t);
      const rise = waistband.distanceTo(hips);
      const position = rise / (rise + bones.thigh * length);
      const curved = hip.clone().sub(waistband.clone().lerp(hem, position));
      centre.addScaledVector(curved, Math.min(1, t / position, (1 - t) / (1 - position)) * free * 0.9);
      const offset = centre.clone().sub(waistband);
      mesh.ring(centre, pelvis, w, d, i > rows ? 1 + 0.028 * (i - rows) : t, (x, z, a, p): void => {
        const u = x * s;
        const inner = Math.min(0, u);
        const seam = clamp(-inner * 1.17);
        const slant = t + sag * (u - 0.35);
        const foldDir = slant + 0.246 * u + 0.068 * u * u;
        const elastic = pleat(foldDir - 0.476, 0.064) * hump((u + 0.38) * 1.14);
        const diagonals =
          pleat(slant - 0.25 - 0.212 * u, 0.057) * hump((u - 0.587) * 1.6) +
          0.7 * pleat(slant - 0.607 + 0.256 * u, 0.051) * hump((u + 0.54) * 1.43);
        const gather =
          pleat(slant - 0.592 + 0.21 * u + 0.061 * u * u, 0.038) * hump((u + 0.15) * 1.3) +
          pleat(slant - 0.283 - 0.1 * u, 0.042) * hump((u - 0.651) * 2.4);
        const pleated = pleat(u - 0.57 + 0.37 * t + 0.081 * s, 0.104) * hump((t - 0.687) * 2.2);
        const vertical =
          pleat(u + 0.295 + 0.319 * t, 0.154) * hump((t - 0.7) * 1.81) +
          0.54 * pleat(u - 0.58 + 0.126 * t, 0.102) * hump((t - 0.8) * 1.888);
        const folds =
          g.thigh *
          ((0.076 + 0.13 * lift) * elastic +
            0.145 * diagonals +
            fullness * 0.475 * vertical +
            0.103 * gather +
            0.116 * pleated +
            0.036 * Math.sin(a * 8 + t * 3.97 + s) * belly);
        const crotch = low * seam * hump((t - 0.441) * 2.43) * (0.018 + t * 0.016);
        const ventRise = vent * hump((a - s * 1.57) * 2.92);
        const flareY =
          t * t * (ventRise - 0.049 * inner + 0.038 * Math.sin(a * 3 + 0.489 * s) + 0.052 * u * lift + sag * (0.45 + 0.65 * u));
        const lengthOffset = (i === rows + 2 ? 0.025 : 0) - flareY;
        const flatten = tight * clamp(angle) * seam;
        point
          .copy(thigh.x)
          .multiplyScalar(x * (w * (1 - flatten) + folds))
          .addScaledVector(thigh.z, z * (d + folds))
          .addScaledVector(thigh.y, lengthOffset * bones.thigh * length);
        const hWidth = width + (g.hipWide * 1.132 - width) * belly;
        const hDepth = depth + (g.hipDeep * 1.09 - depth) * belly * (z < 0 ? 1.25 : 1);
        // 6/40 of a turn is where the centre seam leaves the front panel. Draw the
        // rest inside the garment, then release it around each thigh near the hem.
        const arc = Math.asin(Math.min(1, Math.max(-1, u)));
        const phase = (arc + 0.965) * 0.62;
        const across = Math.sin(phase);
        const inside = clamp(1 + (phase + 0.168) * 7);
        const x0 = s * (across * (hWidth + folds) - 0.0012) + offset.dot(pelvis.x) * across * 0.53;
        const z0 = (hDepth + folds * across) * Math.cos(phase) * Math.sign(z) * inside;
        const seamEase = clamp((t - 0.359 + 0.207 * sidePull) * 1.66);
        const openX = free * (1 - seam) + seam * seamEase;
        p.x = openX * point.dot(pelvis.x) + (1 - openX) * (x0 - offset.dot(pelvis.x));
        p.y = free * point.dot(pelvis.y) + crotch;
        p.z = free * point.dot(pelvis.z) + low * (z0 + z * folds * 0.34) - spread * 0.012 * belly;
      });
    }
    mesh.end();
  }
}
