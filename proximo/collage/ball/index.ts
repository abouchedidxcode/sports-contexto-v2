import {
  BufferAttribute, BufferGeometry, Group, LineBasicMaterial, LineSegments, Quaternion, SphereGeometry,
} from "three";
import type { StageContext } from "../contract/engine";
import type { Ball, CreateBall } from "../contract/parts";
import type { Quat } from "../contract/figure";

const BALL_RADIUS = 0.23;
const SEAM_POINTS = 20;

function createSeamGeometry(radius: number): BufferGeometry {
  const circles = 3;
  const positions = new Float32Array(circles * SEAM_POINTS * 2 * 3);
  let cursor = 0;
  for (let circle = 0; circle < circles; circle++) {
    for (let point = 0; point < SEAM_POINTS; point++) {
      const a = (point / SEAM_POINTS) * Math.PI * 2;
      const b = ((point + 1) / SEAM_POINTS) * Math.PI * 2;
      const write = (angle: number): void => {
        const x = Math.cos(angle) * radius * 1.012;
        const y = Math.sin(angle) * radius * 1.012;
        if (circle === 0) { positions[cursor++] = x; positions[cursor++] = y; positions[cursor++] = 0; }
        else if (circle === 1) { positions[cursor++] = 0; positions[cursor++] = x; positions[cursor++] = y; }
        else { positions[cursor++] = y; positions[cursor++] = 0; positions[cursor++] = x; }
      };
      write(a); write(b);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  return geometry;
}

function createStreakGeometry(radius: number): BufferGeometry {
  const positions = new Float32Array(18);
  for (let line = 0; line < 3; line++) {
    const y = (line - 1) * radius * 0.55;
    const offset = line * 6;
    positions[offset] = -radius * 3.4; positions[offset + 1] = y; positions[offset + 2] = -radius * 0.12;
    positions[offset + 3] = -radius * 0.7; positions[offset + 4] = y * 0.82; positions[offset + 5] = -radius * 0.12;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  return geometry;
}

export const createBall: CreateBall = (stage: StageContext): Ball => {
  const object = new Group();
  object.name = "paper-ball";
  const sphereGeometry = new SphereGeometry(BALL_RADIUS, 16, 12);
  const sphere = stage.paper.cover(sphereGeometry, {
    width: BALL_RADIUS * 2,
    height: BALL_RADIUS * 2,
    print: { paper: stage.palette.spot1, stock: "cream", spots: [stage.palette.spot1, stage.palette.spot2, stage.palette.cream], inkTone: stage.palette.ink },
    castShadow: true,
    receiveShadow: true,
  });
  object.add(sphere.object);
  const seamGeometry = createSeamGeometry(BALL_RADIUS);
  const seam = new LineSegments(seamGeometry, new LineBasicMaterial({ color: stage.palette.ink, transparent: true, opacity: 0.9 }));
  object.add(seam);
  const streakGeometry = createStreakGeometry(BALL_RADIUS);
  const streakMaterial = new LineBasicMaterial({ color: stage.palette.ink, transparent: true, opacity: 0 });
  const streak = new LineSegments(streakGeometry, streakMaterial);
  streak.position.z = -BALL_RADIUS * 0.65;
  object.add(streak);
  const quaternion = new Quaternion();
  let streakAmount = 0;
  const ball: Ball = {
    object,
    radius: BALL_RADIUS,
    place(at: { x: number; y: number; z: number }, turn: Quat): void {
      object.position.set(at.x, at.y, at.z);
      quaternion.set(turn[0], turn[1], turn[2], turn[3]);
      object.quaternion.copy(quaternion);
    },
    streak(amount) {
      streakAmount = Math.min(1, Math.max(0, amount));
      streakMaterial.opacity = streakAmount * 0.82;
      streak.scale.x = 0.62 + streakAmount * 0.65;
      streak.visible = streakAmount > 0.01;
    },
    dispose() {
      sphere.dispose();
      sphereGeometry.dispose();
      seamGeometry.dispose();
      streakGeometry.dispose();
      (seam.material as LineBasicMaterial).dispose();
      streakMaterial.dispose();
      object.removeFromParent();
      streakAmount = 0;
    },
  };
  ball.streak(0);
  return ball;
};
