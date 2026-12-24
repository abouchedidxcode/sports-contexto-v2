import { DataTexture, RGBAFormat } from "three";
import {
  JOINTS, statureFor, HEAD_HEIGHT, type AnchorName, type Bones, type Figure, type FigureFactory, type FigurePicture, type Joint, type Look, type Move, type Moves, type Quat, type Rig, type Vec3,
} from "../contract";

/** Plain bodies and one standing pose. They answer when the figure maker or the moves are missing or could not be built. */

const FLAT: Quat = [0, 0, 0, 1];
const TYPICAL: Look = { id: "", height: 200, weight: 100, source: "typical", hand: "R", cut: "loose", style: "slasher", gear: [] };

function bonesFor(look: Look): Bones {
  const body = statureFor(look.height) - HEAD_HEIGHT * 0.86;
  const share = (part: number): number => body * part;
  return {
    body, head: HEAD_HEIGHT, neck: share(0.06), chest: share(0.17), spine: share(0.12), waist: share(0.07), shoulders: share(0.27), hips: share(0.14), upperArm: share(0.21),
    forearm: share(0.18), hand: share(0.12), thigh: share(0.27), shin: share(0.27), ankle: share(0.05), foot: share(0.17), mass: Math.min(1, Math.max(0, (look.weight - 70) / 75)),
  };
}

/** Standing at attention, straight from the lengths. */
function standing(bones: Bones, into?: Rig): Rig {
  const hip = bones.ankle + bones.shin + bones.thigh;
  const waist = hip + bones.waist;
  const chest = waist + bones.spine;
  const neck = chest + bones.chest;
  const place: Record<Joint, Vec3> = {
    hips: [0, hip, 0], waist: [0, waist, 0], chest: [0, chest, 0], neck: [0, neck, 0], head: [0, neck + bones.neck, 0],
    shoulderL: [bones.shoulders / 2, neck * 0.97, 0], elbowL: [bones.shoulders / 2, neck * 0.97 - bones.upperArm, 0], wristL: [bones.shoulders / 2, neck * 0.97 - bones.upperArm - bones.forearm, 0],
    shoulderR: [-bones.shoulders / 2, neck * 0.97, 0], elbowR: [-bones.shoulders / 2, neck * 0.97 - bones.upperArm, 0], wristR: [-bones.shoulders / 2, neck * 0.97 - bones.upperArm - bones.forearm, 0],
    hipL: [bones.hips / 2, hip, 0], kneeL: [bones.hips / 2, bones.ankle + bones.shin, 0], ankleL: [bones.hips / 2, bones.ankle, 0], toeL: [bones.hips / 2, 0, bones.foot * 0.7],
    hipR: [-bones.hips / 2, hip, 0], kneeR: [-bones.hips / 2, bones.ankle + bones.shin, 0], ankleR: [-bones.hips / 2, bones.ankle, 0], toeR: [-bones.hips / 2, 0, bones.foot * 0.7],
  };
  const turn = Object.fromEntries(JOINTS.map((joint) => [joint, FLAT])) as Record<Joint, Quat>;
  return Object.assign(into ?? ({} as Rig), { bones, at: place, turn, handL: "relaxed", handR: "relaxed", ball: null } satisfies Rig);
}

export function blankMoves(): Moves {
  return {
    bonesFor,
    stranger: bonesFor(TYPICAL),
    move: (name): Move => ({ name, steps: 1, loop: true, beats: {}, pose: (_step, bones, into) => standing(bones, into), travel: () => [0, 0, 0] }),
    between: (_from, to, _share, into) => Object.assign(into, to),
  };
}

const dot = (red: number, green: number, blue: number, alpha: number): DataTexture => {
  const texture = new DataTexture(new Uint8Array([red, green, blue, alpha]), 1, 1, RGBAFormat);
  texture.needsUpdate = true;
  return texture;
};

export function blankFigures(): FigureFactory {
  const flats = dot(200, 190, 170, 0);
  const ink = dot(0, 40, 0, 255);
  const anchor = (x: number, y: number, size: number): FigurePicture["anchors"][AnchorName] => ({ at: [x, y], angle: 0, size });
  return {
    ready: Promise.resolve(),
    figure: (look, bones): Figure => ({
      look, bones, dispose: () => undefined,
      print: () => ({
        shape: { aspect: 0.42, outline: [[0.2, 0], [0.8, 0], [1, 0.12], [0.94, 0.55], [0.86, 1], [0.14, 1], [0.06, 0.55], [0, 0.12]] },
        width: bones.body * 0.42, height: bones.body, origin: [0.5, 1], flats, ink,
        anchors: { neck: anchor(0.5, 0.02, 0.1), chest: anchor(0.5, 0.2, 0.3), handL: anchor(0.95, 0.5, 0.1), handR: anchor(0.05, 0.5, 0.1), footL: anchor(0.7, 1, 0.15), footR: anchor(0.3, 1, 0.15) },
      }),
    }),
    restore: () => undefined,
    dispose: () => { flats.dispose(); ink.dispose(); },
  };
}
