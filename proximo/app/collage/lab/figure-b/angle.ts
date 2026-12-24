import { Euler, Quaternion, Vector3 } from "three";
import { BALL_RADIUS } from "@/collage/moves";
import { JOINTS, type Quat, type Rig, type Vec3 } from "@/collage/contract/figure";

/** A photographer can step to one side. Rotate the entire solved rig about
 * the vertical axis. All planted feet, heights, lengths and hand contacts survive. */
export function viewpoint(pose: Rig, degrees: number): Rig {
  if (!degrees) return pose;
  const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (degrees * Math.PI) / 180);
  const position = (p: Vec3): Vec3 => new Vector3(...p).applyQuaternion(q).toArray();
  const facing = (turn: Quat): Quat => new Quaternion(...turn).premultiply(q).toArray();
  const at = { ...pose.at },
    turn = { ...pose.turn };
  for (const joint of JOINTS) {
    at[joint] = position(at[joint]);
    turn[joint] = facing(turn[joint]);
  }
  const ball = pose.ball ? { ...pose.ball, at: position(pose.ball.at), turn: facing(pose.ball.turn) } : null;
  return { ...pose, at, turn, ball };
}

/** As the shot goes up, the free guide arm falls away from the line of
 * the ball. One shoulder turn, preserving both bones and the elbow angle. */
export function guideHand(rig: Rig): void {
  const rotation = new Quaternion().setFromEuler(new Euler(0.17, 0.647, -0.087, "YXZ"));
  const root = new Vector3(...rig.at.shoulderL);
  for (const name of ["shoulderL", "elbowL", "wristL"] as const) {
    rig.at[name] = new Vector3(...rig.at[name]).sub(root).applyQuaternion(rotation).add(root).toArray();
    rig.turn[name] = new Quaternion(...rig.turn[name]).premultiply(rotation).toArray();
  }
}

/** Turn the leather with the forearm, keeping the solved wrist and fingertips on the same axis. */
export function turnPalm(rig: Rig, radians: number): void {
  if (!rig.ball) return;
  const wrist = new Vector3(...rig.at.wristR);
  const turn = new Quaternion(...rig.turn.wristR);
  turn.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, -1, 0), radians));
  rig.turn.wristR = turn.toArray();
  const hand = rig.bones.hand;
  rig.ball.at = new Vector3(BALL_RADIUS + hand * 0.1, -0.55 * hand, 0).applyQuaternion(turn).add(wrist).toArray();
}
