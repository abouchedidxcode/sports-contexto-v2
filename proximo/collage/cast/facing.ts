import { JOINTS, type Rig } from "../contract";
import { copyRig, openRig, type OpenRig } from "../moves/rig";

/**
 * The same pose seen from a little to the side: the body turns on the floor and the head keeps looking where it looked. Faces are photos and
 * always look at us, so a body that never stands square under them is what makes somebody stand there instead of posing for a passport.
 * Positive turns the chest to the right side of the picture.
 */
export function faced(rig: Rig, angle: number, into: Rig | undefined): Rig {
  const turned = openRig(into, rig.bones);
  copyRig(rig as unknown as OpenRig, turned);
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const [half, rest] = [Math.sin(angle / 2), Math.cos(angle / 2)];
  const around = (at: [number, number, number]): void => { const [x, , z] = at; at[0] = x * cos + z * sin; at[2] = z * cos - x * sin; };
  const twist = (turn: [number, number, number, number]): void => {
    const [x, y, z, w] = turn;
    turn[0] = rest * x + half * z;
    turn[1] = rest * y + half * w;
    turn[2] = rest * z - half * x;
    turn[3] = rest * w - half * y;
  };
  for (const joint of JOINTS) {
    around(turned.at[joint]);
    if (joint !== "head") twist(turned.turn[joint]);
  }
  if (turned.ball) { around(turned.ball.at); twist(turned.ball.turn); }
  return turned as unknown as Rig;
}
