"use client";
import { Color, Group, Vector3 } from "three";
import { LabCanvas } from "../../engine/LabCanvas";
import { slap } from "../../engine/ease";
import type { LabStage } from "../../engine/lab";
import { BASELINE_Z, BOARD_Z, COURT_HALF_WIDTH, HALF_COURT_Z, MYSTERY_Z, RIM_HEIGHT } from "../../contract";

/** Bare cards on a bare court: only the clock, the camera and the easing on trial. */
function dress(stage: LabStage): void {
  const { paper, scene, motions } = stage.context;
  scene.background = new Color("#1b1917");
  const court = new Group();
  const floor = paper.piece({ width: COURT_HALF_WIDTH * 2, height: HALF_COURT_Z - BASELINE_Z, print: { paper: "#f2661f" }, castShadow: false });
  floor.object.rotation.x = -Math.PI / 2;
  floor.object.position.set(0, 0, HALF_COURT_Z);
  const board = paper.piece({ width: 1.9, height: 1.2, print: { paper: "#f4e9d0" } });
  board.object.position.set(0, RIM_HEIGHT - 0.15, BOARD_Z);
  const mystery = paper.piece({ width: 0.9, height: 2.35, print: { blackout: 1 } });
  mystery.object.position.set(0, 0, MYSTERY_Z);
  court.add(floor.object, board.object, mystery.object);
  scene.add(court);
  const standing = [new Vector3(-1.4, 3.95, BOARD_Z), new Vector3(1.4, 3.95, BOARD_Z), new Vector3(-3.4, 0, 12.4), new Vector3(3.4, 0, 12.4)];
  void stage.rig.move(stage.rig.fit(standing, { pitch: 31, yaw: 0, lens: 24 }), 0);
  const card = paper.piece({ width: 0.9, height: 2.2, print: { paper: "#1a7fc4" } });
  scene.add(card.object);
  const land = (): void => {
    const to = new Vector3(-2.4 + stage.context.random() * 4.8, 0, 3 + stage.context.random() * 8);
    void motions.run(0.7, (share) => { card.object.position.set(to.x, (1 - share) * 4, to.z + (1 - share) * 5); card.object.rotation.x = (1 - share) * 1.4; }, { ease: slap }).done
      .then(() => { stage.rig.kick(0.6); return motions.wait(0.9).done; }).then(land);
  };
  land();
}

export function MotionLab(): React.ReactElement {
  return <LabCanvas parts={{}} onStage={dress} />;
}
