import { CircleGeometry, Group, Matrix3, Matrix4, Mesh, Quaternion, Vector2, Vector3 } from "three";
import type { StageContext } from "../contract/engine";
import type { Quat } from "../contract/figure";
import type { CutShape } from "../contract/paper";
import type { Ball, CreateBall } from "../contract/parts";
import { ballPrint } from "./print";
import { speedStrokes } from "./streaks";

export const BALL_RADIUS = 0.23;
/** The cut edge stands this far off the ball. */
const EDGE = 1.27;
const CARD = 0.04;
/** Scissors turn a circle into corners: twelve of them, no two alike. */
const CORNERS = [1, 0.965, 1.012, 0.985, 1.02, 0.97, 1.006, 0.99, 1.018, 0.962, 1.004, 0.982] as const;
const SHAPE: CutShape = {
  aspect: 1,
  outline: CORNERS.map((far, i) => { const turn = ((i + (i % 3) * 0.12) / CORNERS.length) * Math.PI * 2; return [0.5 + Math.sin(turn) * 0.49 * far, 0.5 - Math.cos(turn) * 0.49 * far] as const; }),
};

/** A paper basketball: a flat cut-out that always looks at the camera, with the turned ball printed on it afresh for every held pose. */
export const createBall: CreateBall = (stage: StageContext): Ball => {
  const { paper } = stage;
  const object = new Group();
  object.name = "paper-ball";
  const size = BALL_RADIUS * EDGE * 2;
  const card = paper.piece({ shape: SHAPE, height: size, origin: [0.5, 0.5], thickness: CARD, crease: 0.15, print: { stock: "cream" } });
  const print = ballPrint(paper.shade, BALL_RADIUS);
  const disc = new CircleGeometry(BALL_RADIUS * 1.075, 40);
  const face = new Mesh(disc, print.material);
  face.position.z = CARD / 2 + 0.004;
  const canvas = new Vector2();
  face.onBeforeRender = (renderer) => { renderer.getDrawingBufferSize(canvas); print.size(canvas.x, canvas.y); };
  const streaks = speedStrokes(paper.shade, BALL_RADIUS);
  const trail = new Mesh(streaks.geometry, streaks.material);
  trail.position.z = -CARD;
  trail.visible = false;
  object.add(card.object, face, trail);

  const [last, way, seen, spun] = [new Vector3(), new Vector3(), new Quaternion(), new Quaternion()];
  const [toWorld, toBall, turned] = [new Matrix4(), new Matrix4(), new Matrix3()];
  let palette = "";

  return {
    object,
    radius: BALL_RADIUS,
    place(at: Vector3, turn: Quat): void {
      if (palette !== stage.palette.id) { palette = stage.palette.id; print.ink(stage.palette); streaks.ink(stage.palette); }
      const eye = stage.rig?.camera;
      if (eye) object.quaternion.copy(eye.quaternion);
      /* From the flat picture to the world, and from there onto the ball as it lies in its own turn. */
      toWorld.makeRotationFromQuaternion(object.quaternion);
      toBall.makeRotationFromQuaternion(spun.set(turn[0], turn[1], turn[2], turn[3]).invert());
      print.turn.copy(turned.setFromMatrix4(toBall.multiply(toWorld)));
      way.copy(last).sub(at);
      if (way.lengthSq() > 1e-6) { way.applyQuaternion(seen.copy(object.quaternion).invert()); trail.rotation.z = Math.atan2(way.y, way.x); }
      last.copy(at);
      object.position.copy(at);
    },
    streak(amount: number): void {
      const shown = Math.min(1, Math.max(0, amount));
      trail.visible = shown > 0.02;
      streaks.show(0.25 + shown * 0.75);
    },
    dispose(): void { card.dispose(); print.dispose(); streaks.dispose(); disc.dispose(); object.removeFromParent(); },
  };
};
