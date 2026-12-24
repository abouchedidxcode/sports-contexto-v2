import type { Bones, Rig } from "../../contract";
import { armPose, fillArm, shoulderSpindles, type ArmPose } from "./arm";
import { Flesh } from "./flesh";
import { girthOf, type Girth } from "./girth";
import type { BallPose } from "./grip";
import { fillHand, handPose, layHand, type HandPose } from "./hand";
import { legPose, legSpindles, type LegPose } from "./leg";
import { layLimb } from "./limb";
import { GRID, PATCHES, patchIndex, type Patch } from "./patches";
import { Rails } from "./rails";
import { collarOf, layNeck, layTrunk, trunkPose, trunkSpindles, type TrunkPose } from "./trunk";

/** Everything the drawing needs to know about a pose. */
export interface Posed {
  bones: Bones; girth: Girth; trunk: TrunkPose;
  arms: [ArmPose, ArmPose]; legs: [LegPose, LegPose]; hands: [HandPose, HandPose];
  /** The ball when it is printed together with the hands that hold it. */
  ball: BallPose | null;
}

export const poseBody = (rig: Rig): Posed => {
  const { bones } = rig;
  const arms: [ArmPose, ArmPose] = [armPose(rig, "L"), armPose(rig, "R")];
  return {
    bones, girth: girthOf(bones), trunk: trunkPose(rig), arms, legs: [legPose(rig, "L"), legPose(rig, "R")],
    hands: [handPose(arms[0], bones, rig.handL), handPose(arms[1], bones, rig.handR)], ball: null,
  };
};

/** The solid of one pose, ready for the graphics card: spindles, rails and which sheet is wrapped around which spindles. */
export class Solid {
  readonly flesh = new Flesh();
  readonly rails = new Rails();
  /** First spindle, how many, sharpness of the melt, spare. */
  readonly table = new Float32Array(PATCHES.length * 4);
  private current = -1;

  begin(): void { this.flesh.clear(); this.table.fill(0); this.current = -1; }

  open(patch: Patch, sharp: number): void {
    this.close();
    this.current = patchIndex(patch);
    this.table[this.current * 4] = this.flesh.count;
    this.table[this.current * 4 + 2] = sharp;
  }

  close(): void {
    if (this.current >= 0) this.table[this.current * 4 + 1] = this.flesh.count - (this.table[this.current * 4] as number);
    this.current = -1;
  }

  fill(body: Posed): void {
    const { flesh, rails } = this;
    const { bones, girth, trunk, arms, legs, hands } = body;
    const trunkMuscles = trunkSpindles(trunk, arms, bones, girth);
    this.open("torso", 5.2 / girth.chestDeep);
    flesh.addAll(trunkMuscles);
    for (const arm of arms) flesh.addAll(shoulderSpindles(arm, girth));
    layTrunk(rails, "torso", GRID.torso[0], trunk, bones, girth, 0, -bones.waist * 0.2);
    this.open("neck", 6.5 / (collarOf(bones) * 0.8));
    flesh.addAll(trunkMuscles.filter((_, index) => index > 1));
    layNeck(rails, GRID.neck[0], trunk, bones, girth);
    arms.forEach((arm, index) => {
      const patch: Patch = index === 0 ? "armL" : "armR";
      this.open(patch, 7.2 / girth.upperArm);
      fillArm(flesh, arm, bones, girth);
      flesh.addAll(trunkMuscles.slice(5 + index * 7 + 3, 5 + index * 7 + 7));
      const { upper, lower, hand } = arm;
      layLimb(rails, patch, GRID[patch][0], {
        root: upper.at, middle: lower.at, end: hand.at, fronts: [upper.z, lower.z],
        guess: [girth.shoulder, girth.upperArm, girth.upperArm * 0.8, girth.forearm, girth.wrist], from: 0, cap: true, over: girth.palm * 0.6,
      });
    });
    legs.forEach((leg, index) => {
      const patch: Patch = index === 0 ? "legL" : "legR";
      this.open(patch, 7.5 / girth.calf);
      flesh.addAll(legSpindles(leg, bones, girth));
      const { upper, lower, foot } = leg;
      layLimb(rails, patch, GRID[patch][0], {
        root: upper.at, middle: lower.at, end: foot.at, fronts: [upper.z, lower.z],
        guess: [girth.thigh, girth.thigh * 0.96, girth.knee, girth.calf, girth.ankle], from: 0.12, cap: false, over: bones.ankle * 0.4,
      });
    });
    hands.forEach((hand) => {
      const sharp = 80 / hand.long;
      fillHand(flesh, hand, girth, (patch) => this.open(patch, sharp));
      this.close();
      layHand(rails, hand, girth, GRID.palmL[0], (patch) => GRID[patch][0]);
    });
    this.close();
  }
}
