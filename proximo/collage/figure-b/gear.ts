import type { Look, Rig, Side } from "../contract/figure";
import type { Girth } from "../moves/bones";
import { frame, hump, Loft, rotate, Surface, v } from "./loft";

export const eras = { belted: 0, short: 1, loose: 2, baggy: 3, slim: 4 } as const;

/** The knit follows the calf. A return at the top edge leaves a narrow cast shadow. */
export function socks(mesh: Loft, rig: Rig, side: Side, look: Look, g: Girth): void {
  const { at, turn } = rig;
  const knee = v(at[`knee${side}`]),
    ankle = v(at[`ankle${side}`]);
  const axes = frame(knee, ankle, rotate(turn[`knee${side}`], 0, 0, 1));
  const high = look.gear.includes("longSocks");
  const start = high
    ? 0.187
    : look.cut === "short"
      ? 0.381
      : look.cut === "belted"
        ? 0.477
        : look.cut === "slim"
          ? 0.712
          : look.cut === "loose"
            ? 0.552
            : 0.656;
  mesh.begin(20, Surface.Sock);
  for (const [t, r] of [
    [0, 0.877],
    [0.006, 1.024],
    [0.036, 1.026],
    [0.113, 1.012],
    [0.191, 1.031],
    [0.221, 1.023],
    [0.35, 1.024],
    [0.484, 1.022],
    [0.61, 1.023],
    [0.711, 1.091],
    [0.743, 1.045],
    [0.781, 1.117],
    [0.848, 1.053],
    [0.961, 1.067],
    [1.04, 1.068],
  ] as const) {
    const station = start + (1.038 - start) * t;
    const centre = knee.clone().lerp(ankle, station);
    const belly = hump((station - 0.36) * 2.296);
    const radius = r * (g.ankle * 1.058 + (g.calf * 1.104 - g.ankle * 1.058) * belly);
    centre.addScaledVector(axes.z, -g.knee * (belly * 0.121 + 0.022));
    mesh.ring(centre, axes, radius, radius * 1.073, t, (x, z, _a, p): void => {
      p.y += g.ankle * 0.071 * x * hump((t - 0.766) * 5.23);
      p.z -= g.ankle * 0.06 * hump((t - 0.743) * 12.5) * z;
    });
  }
  mesh.end();
}

export function tape(mesh: Loft, rig: Rig, side: Side, g: Girth): void {
  const elbow = v(rig.at[`elbow${side}`]),
    wrist = v(rig.at[`wrist${side}`]);
  const axes = frame(elbow, wrist, rotate(rig.turn[`elbow${side}`], 0, 0, 1));
  mesh.begin(18, Surface.Band);
  for (const [t, r] of [
    [-0.03, 0.92],
    [0, 1.257],
    [0.06, 1.294],
    [0.31, 1.269],
    [0.785, 1.213],
    [0.956, 1.242],
    [1, 1.217],
    [1.06, 0.889],
  ] as const) {
    const centre = wrist.clone().addScaledVector(axes.y, (t - 1.3) * g.wrist * 1.51);
    mesh.ring(centre, axes, g.wrist * r, g.wrist * r, t, (_x, z, a, p): void => {
      p.y += g.wrist * (0.049 * Math.sin(a * 4) + 0.061 * z);
    });
  }
  mesh.end();
}
