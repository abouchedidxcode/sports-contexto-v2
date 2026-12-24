import { Euler, Quaternion, Vector3 } from "three";
import type { Bones, HandShape, Joint, Quat, Rig, Vec3 } from "../../contract";

/** Degrees around x, y and z for each joint, against its parent. Joints left out stay straight. */
export interface Bend {
  turns: Partial<Record<Joint, readonly [number, number, number]>>;
  handL?: HandShape;
  handR?: HandShape;
  ball?: { at: Vec3; held: "L" | "R" | "both" | null };
}

const PARENT: Partial<Record<Joint, Joint>> = {
  waist: "hips", chest: "waist", neck: "chest", head: "neck", shoulderL: "chest", elbowL: "shoulderL", wristL: "elbowL", shoulderR: "chest", elbowR: "shoulderR", wristR: "elbowR",
  hipL: "hips", kneeL: "hipL", ankleL: "kneeL", toeL: "ankleL", hipR: "hips", kneeR: "hipR", ankleR: "kneeR", toeR: "ankleR",
};

/** Forward bending of a whole skeleton, for looking at bodies before there are moves. */
export function bendRig(bones: Bones, bend: Bend): Rig {
  const offset: Record<Joint, readonly [number, number, number]> = {
    hips: [0, 0, 0], waist: [0, bones.waist, 0], chest: [0, bones.spine, 0], neck: [0, bones.chest, 0], head: [0, bones.neck, 0],
    shoulderL: [bones.shoulders / 2, bones.chest * 0.8, 0], elbowL: [0, -bones.upperArm, 0], wristL: [0, -bones.forearm, 0],
    shoulderR: [-bones.shoulders / 2, bones.chest * 0.8, 0], elbowR: [0, -bones.upperArm, 0], wristR: [0, -bones.forearm, 0],
    hipL: [bones.hips / 2, 0, 0], kneeL: [0, -bones.thigh, 0], ankleL: [0, -bones.shin, 0], toeL: [0, -bones.ankle * 0.64, bones.foot * 0.43],
    hipR: [-bones.hips / 2, 0, 0], kneeR: [0, -bones.thigh, 0], ankleR: [0, -bones.shin, 0], toeR: [0, -bones.ankle * 0.64, bones.foot * 0.43],
  };
  const turns = {} as Record<Joint, Quaternion>;
  const places = {} as Record<Joint, Vector3>;
  const rad = Math.PI / 180;
  const visit = (joint: Joint): void => {
    if (turns[joint]) return;
    const [x, y, z] = bend.turns[joint] ?? [0, 0, 0];
    const own = new Quaternion().setFromEuler(new Euler(x * rad, y * rad, z * rad, "YXZ"));
    const parent = PARENT[joint];
    if (!parent) { turns[joint] = own; places[joint] = new Vector3(0, 0, 0); return; }
    visit(parent);
    turns[joint] = turns[parent].clone().multiply(own);
    places[joint] = new Vector3(...offset[joint]).applyQuaternion(turns[parent]).add(places[parent]);
  };
  const joints = Object.keys(offset) as Joint[];
  joints.forEach(visit);
  const low = Math.min(places.ankleL.y, places.ankleR.y) - bones.ankle;
  const at = {} as Record<Joint, Vec3>; const turn = {} as Record<Joint, Quat>;
  for (const joint of joints) {
    const place = places[joint]; const spin = turns[joint];
    at[joint] = [place.x, place.y - low, place.z];
    turn[joint] = [spin.x, spin.y, spin.z, spin.w];
  }
  return { bones, at, turn, handL: bend.handL ?? "relaxed", handR: bend.handR ?? "relaxed", ball: bend.ball ? { at: bend.ball.at, turn: [0, 0, 0, 1], held: bend.ball.held } : null };
}

export const STAND: Bend = {
  turns: { shoulderL: [6, 12, 9], elbowL: [-14, 0, 0], wristL: [0, 25, -4], shoulderR: [6, -12, -9], elbowR: [-14, 0, 0], wristR: [0, -25, 4], hipL: [0, 14, 5], hipR: [0, -14, -5], ankleL: [0, 8, -5], ankleR: [0, -8, 5] },
};
export const STANCE: Bend = {
  turns: {
    hips: [22, -14, 0], waist: [8, 4, 0], chest: [6, 6, 0], neck: [-14, 4, 0],
    shoulderL: [-24, 40, 52], elbowL: [-36, 0, 0], wristL: [-10, 40, 0], shoulderR: [-18, -30, -58], elbowR: [-30, 0, 0], wristR: [-10, -40, 0],
    hipL: [-74, 34, 12], kneeL: [78, 0, 0], ankleL: [-24, 10, 0], hipR: [-62, -40, -14], kneeR: [62, 0, 0], ankleR: [-20, -10, 0],
  },
  handL: "open", handR: "open",
};
export const DUNK: Bend = {
  turns: {
    hips: [6, 34, -8], waist: [-8, 10, -6], chest: [-10, 8, -4], neck: [6, -20, 0],
    shoulderL: [-168, 10, 14], elbowL: [-22, 0, 0], wristL: [-20, 20, 0], shoulderR: [-60, -30, -70], elbowR: [-40, 0, 0], wristR: [0, -30, 0],
    hipL: [-82, 6, 10], kneeL: [96, 0, 0], ankleL: [28, 0, 0], hipR: [22, -8, -6], kneeR: [48, 0, 0], ankleR: [34, 0, 0],
  },
  handL: "palm", handR: "open",
};
