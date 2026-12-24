import { Vector3 } from "three";
import type { HandShape, Rig, Side } from "../contract/figure";
import { BALL_RADIUS } from "../moves/bones";
import { clamp, frame, hump, Loft, rotate, Surface, v, type Axes } from "./loft";

type Gesture = readonly [spread: number, base: number, middle: number, tip: number, thumb: number, opposition: number];
const gestures: Record<HandShape, Gesture> = {
  relaxed: [0.257, 0.193, 0.583, 1.07, 0.662, 0.282],
  open: [0.827, -0.056, 0.035, 0.214, 1.16, 0.249],
  flat: [0.346, 0, 0.054, 0.156, 0.948, 0.189],
  hold: [0.72, 0.28, 0.61, 0.89, 0.88, 0.68],
  palm: [1.12, 0.23, 0.52, 0.87, 0.97, 0.58],
  point: [0.21, 1.24, 2.99, 4.32, 0.54, 0.94],
  fist: [0.08, 1.38, 2.94, 4.31, 0.28, 1.09],
  grip: [0.16, 0.81, 2.32, 3.67, 0.55, 1.32],
};
const lengths = [0.369, 0.456, 0.497, 0.443];
const widths = [0.044, 0.051, 0.053, 0.052];
const fingerProfile = [
  [-0.146, 0.61],
  [0.008, 1.09],
  [0.25, 0.946],
  [0.412, 0.934],
  [0.486, 1.073],
  [0.58, 0.898],
  [0.713, 0.818],
  [0.769, 0.885],
  [0.86, 0.79],
  [0.94, 0.74],
  [0.986, 0.53],
  [1.01, 0.16],
] as const;

/** A knuckle and three phalanges. Each section follows the tangent halfway through a bend. */
function digit(
  mesh: Loft,
  base: Vector3,
  dir: Vector3,
  palm: Vector3,
  bends: number[],
  length: number,
  radius: number,
  ball: Vector3 | null,
): void {
  const cross = palm.clone().cross(dir).normalize();
  const axes: Axes = { x: cross, y: dir.clone(), z: palm.clone() };
  const centre = base.clone(),
    move = new Vector3(),
    contact = base.clone();
  let last = 0,
    prev = 0;
  mesh.begin(9, Surface.Finger);
  for (const [t, r] of fingerProfile) {
    if (mesh.detail !== "hero" && (t === 0.25 || t === 0.713 || t === 0.86)) continue;
    const index = t < 0.47 ? 0 : t < 0.768 ? 1 : 2;
    const curl = bends[index]!;
    const a = t === 0.486 || t === 0.769 ? (prev + curl) / 2 : curl;
    axes.y.copy(dir).multiplyScalar(Math.cos(a)).addScaledVector(palm, Math.sin(a));
    axes.z.crossVectors(axes.y, cross);
    move.copy(dir).multiplyScalar(Math.cos(prev)).addScaledVector(palm, Math.sin(prev));
    centre.addScaledVector(move, (t - last) * length);
    // The pads turn in to meet the ball. Blend up from each knuckle so the
    // contact does not move the fingers away from their roots on the palm.
    contact.copy(centre);
    if (ball) {
      const offset = move.subVectors(centre, ball);
      const distance = offset.length();
      const pinch = clamp((0.135 - Math.abs(distance - BALL_RADIUS)) / 0.072);
      contact.addScaledVector(offset, clamp(t * 1.89) * pinch * ((BALL_RADIUS + radius * 0.78) / Math.max(distance, 0.001) - 1));
    }
    mesh.ring(contact, axes, r * radius, r * radius * (t > 0.88 ? 0.85 : 1.09), t);
    last = t;
    prev = curl;
  }
  mesh.end();
}

export function hand(mesh: Loft, rig: Rig, side: Side, wristRadius: number): void {
  const q = rig.turn[`wrist${side}`],
    wrist = v(rig.at[`wrist${side}`]);
  const shape = rig[`hand${side}`],
    sign = side === "L" ? 1 : -1;
  const length = rig.bones.hand;
  const down = rotate(q, 0, -1, 0),
    forward = rotate(q, -sign, 0, 0);
  // Relaxed fingers trail the thigh. Pronation brings the thumb forward of the index.
  if (shape === "relaxed") forward.applyAxisAngle(down, sign * (side === "L" ? 0.426 : 0.638));
  const ball =
    (shape === "palm" || shape === "hold") && rig.ball && (rig.ball.held === side || rig.ball.held === "both") ? v(rig.ball.at) : null;
  if (ball && shape === "hold") {
    // The solver aims the wrist at the ball. Tip the palm so its centre, half
    // a hand further on, is tangent to the leather instead of pointing away.
    const centre = ball.clone().sub(wrist);
    const distance = centre.length();
    if (distance > 0.001 && distance < length + BALL_RADIUS) {
      const radial = centre.divideScalar(distance);
      const sideward = down.clone().multiplyScalar(0.64).addScaledVector(forward, -0.36);
      sideward.addScaledVector(radial, -sideward.dot(radial));
      if (sideward.lengthSq() > 0.00001) {
        sideward.normalize();
        const across = clamp((BALL_RADIUS + length * 0.094) / distance);
        const along = Math.sqrt(Math.max(0, 1 - across * across));
        down.copy(radial).multiplyScalar(along).addScaledVector(sideward, across);
        forward.copy(radial).multiplyScalar(across).addScaledVector(sideward, -along);
      }
    }
  }
  const axes = frame(wrist, wrist.clone().add(down), forward);
  axes.x.multiplyScalar(sign);
  const { x, y, z } = axes;
  const [spread, bend, curl, tip, abduct, oppose] = gestures[shape];
  const scale = 0.94 + 0.17 * rig.bones.mass;
  const r = wristRadius / length;
  mesh.begin(20, Surface.Skin);
  for (const [t, w, d] of [
    [-0.055, r * 0.7, r * 0.56],
    [0.01, r * 1.14, r * 0.85],
    [0.14, 0.197, 0.12],
    [0.29, 0.224, 0.117],
    [0.398, 0.226, 0.11],
    [0.451, 0.219, 0.103],
    [0.49, 0.207, 0.083],
    [0.514, 0.159, 0.052],
    [0.529, 0.091, 0.022],
  ] as const) {
    const centre = wrist.clone().addScaledVector(y, t * length);
    mesh.ring(centre, axes, w * length, d * length, t, (sx, sz, _a, p): void => {
      // Four bony ridges on the back of the hand converge at the wrist.
      const outside = Math.max(0, -sz);
      const knuckle = Math.pow(0.5 - 0.5 * Math.cos((p.x * 58) / length), 2);
      const swell = hump((t - 0.443) * 8.4) * knuckle;
      const tendon = hump((t - 0.31) * 4.86) * knuckle;
      const thenar = hump((sx - 0.564) * 1.83) * hump((t - 0.291) * 4.76);
      p.y += length * (0.032 * sx - 0.049 * sx * sx + 0.022 * swell) * t * 2;
      p.z += length * (0.043 * sx * sx + 0.057 * thenar * Math.max(sz, 0) - outside * (0.024 * swell + 0.013 * tendon));
    });
  }
  mesh.end();

  for (let i = 0; i < 4; i++) {
    const u = i - 1.5;
    const spreadAngle = (0.24 * u + (i === 3 ? -0.056 : 0)) * spread;
    const base = wrist
      .clone()
      .addScaledVector(x, length * u * 0.105)
      .addScaledVector(y, length * (0.454 + 0.019 * u - 0.013 * u * u))
      .addScaledVector(z, length * 0.014 * u * u);
    const dir = y.clone().multiplyScalar(Math.cos(spreadAngle)).addScaledVector(x, Math.sin(spreadAngle));
    const offset = (shape === "relaxed" ? 0.136 : shape === "open" ? 0.054 : 0.017) * -u;
    const bends = shape === "point" && i === 3 ? [-0.07, 0.017, 0.053] : [bend + offset, curl + offset, tip + offset];
    digit(mesh, base, dir, z, bends, length * lengths[i]!, length * widths[i]! * scale, ball);
  }

  const thumbBase = wrist
    .clone()
    .addScaledVector(y, length * 0.239)
    .addScaledVector(x, length * 0.122)
    .addScaledVector(z, length * 0.055);
  const dir = x.clone().multiplyScalar(Math.sin(abduct)).addScaledVector(y, Math.cos(abduct));
  const folded = shape === "point" || shape === "fist" || shape === "grip";
  const toward = folded ? z.clone().addScaledVector(x, -0.72).normalize() : z;
  digit(
    mesh,
    thumbBase,
    dir,
    toward,
    [oppose * 0.72, oppose * 0.97, oppose + (folded ? 0.77 : 0.12)],
    length * 0.457,
    length * 0.066 * scale,
    ball,
  );
}
