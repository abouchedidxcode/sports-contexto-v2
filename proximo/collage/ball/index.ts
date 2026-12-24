import {
  BufferAttribute, BufferGeometry, CircleGeometry, Group, LineBasicMaterial, LineSegments, Points, PointsMaterial, Quaternion, SphereGeometry,
} from "three";
import type { StageContext } from "../contract/engine";
import type { Ball, CreateBall } from "../contract/parts";
import type { Quat } from "../contract/figure";
import { createSpeedGeometry } from "../hoop/geometry";

const BALL_RADIUS = 0.23;
const SEAM_POINTS = 32;

function createSeamGeometry(radius: number): BufferGeometry {
  const curveCount = 4;
  const positions = new Float32Array(curveCount * SEAM_POINTS * 2 * 3);
  let cursor = 0;
  const write = (curve: number, angle: number): void => {
    const offset = radius * 1.025;
    const x = Math.cos(angle) * offset;
    const y = Math.sin(angle) * offset;
    if (curve === 0) { positions[cursor++] = x; positions[cursor++] = y; positions[cursor++] = 0; }
    else if (curve === 1) { positions[cursor++] = 0; positions[cursor++] = x; positions[cursor++] = y; }
    else {
      const side = curve === 2 ? -1 : 1;
      positions[cursor++] = side * radius * 0.38 + Math.sin(angle) * radius * 0.42;
      positions[cursor++] = y * 0.86;
      positions[cursor++] = Math.cos(angle) * radius * 0.84;
    }
  };
  for (let curve = 0; curve < curveCount; curve++) for (let point = 0; point < SEAM_POINTS; point++) {
    const start = point / SEAM_POINTS * Math.PI * 2;
    const end = (point + 1) / SEAM_POINTS * Math.PI * 2;
    write(curve, start); write(curve, end);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  return geometry;
}

export const createBall: CreateBall = (stage: StageContext): Ball => {
  const object = new Group();
  object.name = "paper-ball";
  const borderGeometry = new CircleGeometry(BALL_RADIUS * 1.18, 24);
  const border = stage.paper.cover(borderGeometry, { width: BALL_RADIUS * 2.36, height: BALL_RADIUS * 2.36, print: { paper: stage.palette.ink, stock: "black" }, castShadow: true });
  const creamGeometry = new CircleGeometry(BALL_RADIUS * 1.1, 24);
  const cream = stage.paper.cover(creamGeometry, { width: BALL_RADIUS * 2.2, height: BALL_RADIUS * 2.2, print: { paper: stage.palette.cream, stock: "cream" }, castShadow: true });
  border.object.position.z = -0.035; cream.object.position.z = -0.02; border.object.renderOrder = 1; cream.object.renderOrder = 2;
  const ballGeometry = new SphereGeometry(BALL_RADIUS, 20, 14);
  const ballFace = stage.paper.cover(ballGeometry, { width: BALL_RADIUS * 2, height: BALL_RADIUS * 2, print: { paper: stage.palette.spot1, stock: "cream", spots: [stage.palette.spot1, stage.palette.spot2, stage.palette.cream], inkTone: stage.palette.ink }, castShadow: true, receiveShadow: true });
  ballFace.object.renderOrder = 3;
  object.add(border.object, cream.object, ballFace.object);

  const seamGeometry = createSeamGeometry(BALL_RADIUS);
  const seamMaterial = new LineBasicMaterial({ color: stage.palette.ink, transparent: true, opacity: 0.98, depthTest: false });
  const seam = new LineSegments(seamGeometry, seamMaterial); seam.renderOrder = 5; object.add(seam);
  const grainGeometry = new BufferGeometry();
  const grain: number[] = [];
  for (let row = 0; row < 7; row++) for (let col = 0; col < 9; col++) {
    const u = (col + 0.5) / 9; const v = (row + 0.5) / 7; const theta = u * Math.PI * 2; const phi = v * Math.PI; const radius = BALL_RADIUS * 1.006;
    grain.push(Math.sin(phi) * Math.cos(theta) * radius, Math.cos(phi) * radius, Math.sin(phi) * Math.sin(theta) * radius);
  }
  grainGeometry.setAttribute("position", new BufferAttribute(new Float32Array(grain), 3));
  const grainMaterial = new PointsMaterial({ color: stage.palette.ink, size: 0.011, transparent: true, opacity: 0.18, sizeAttenuation: true, depthTest: false });
  const grainDots = new Points(grainGeometry, grainMaterial); grainDots.renderOrder = 4; object.add(grainDots);

  const speedGeometry = createSpeedGeometry(BALL_RADIUS);
  const speed = stage.paper.cover(speedGeometry, { width: 1.1, height: 0.8, print: { paper: stage.palette.cream, stock: "cream" }, castShadow: false, receiveShadow: false });
  speed.object.position.z = -BALL_RADIUS * 0.66; object.add(speed.object);

  const quaternion = new Quaternion(); let streakAmount = 0; let paletteId = stage.palette.id;
  const refreshPrint = (): void => {
    const palette = stage.palette;
    if (palette.id === paletteId) return;
    border.print({ paper: palette.ink, stock: "black" });
    cream.print({ paper: palette.cream, stock: "cream" });
    ballFace.print({ paper: palette.spot1, spots: [palette.spot1, palette.spot2, palette.cream], inkTone: palette.ink });
    seamMaterial.color.set(palette.ink);
    paletteId = palette.id;
  };
  const ball: Ball = {
    object,
    radius: BALL_RADIUS,
    place(at: { x: number; y: number; z: number }, turn: Quat): void { refreshPrint(); object.position.set(at.x, at.y, at.z); quaternion.set(turn[0], turn[1], turn[2], turn[3]); object.quaternion.copy(quaternion); },
    streak(amount: number): void { streakAmount = Math.min(1, Math.max(0, amount)); speed.object.visible = streakAmount > 0.01; speed.object.scale.set(0.55 + streakAmount * 0.72, 0.7 + streakAmount * 0.3, 1); },
    dispose(): void { border.dispose(); cream.dispose(); ballFace.dispose(); speed.dispose(); borderGeometry.dispose(); creamGeometry.dispose(); ballGeometry.dispose(); speedGeometry.dispose(); seamGeometry.dispose(); grainGeometry.dispose(); seamMaterial.dispose(); grainMaterial.dispose(); object.removeFromParent(); streakAmount = 0; },
  };
  ball.streak(0);
  return ball;
};
