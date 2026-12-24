import {
  BufferAttribute, BufferGeometry, Group, LineBasicMaterial, LineSegments, TorusGeometry, Vector3,
} from "three";
import type { CreateHoop, Hoop } from "../contract/parts";
import { BOARD_Z, RIM_HEIGHT, RIM_RADIUS } from "../contract/court";
import type { Palette } from "../contract/palettes";
import type { Piece } from "../contract/paper";
import type { StageContext } from "../contract/engine";
import { spring, springAt, type Spring } from "../engine/spring";

const BOARD_HEIGHT = 1.22;
const BOARD_WIDTH = 1.82;
const NET_STRANDS = 12;
const NET_POINTS = 6;
const NET_STEP = 1 / 120;
const NET_BOTTOM = -0.94;
const NET_LENGTH = Math.abs(NET_BOTTOM);
const NET_RADIUS = 0.26;
const CARD_SHAPE = {
  aspect: BOARD_WIDTH / BOARD_HEIGHT,
  outline: [[0.01, 0.02], [0.98, 0], [1, 0.97], [0.03, 1], [0, 0.52]] as const,
};
const squareShape = { aspect: 1.08, outline: [[0.02, 0.02], [0.98, 0], [1, 0.96], [0.05, 1], [0, 0.1]] as const };

interface HoopPiece extends Piece { readonly object: Piece["object"] }

function addPiece(group: Group, piece: HoopPiece, x: number, y: number, z: number): void {
  piece.object.position.set(x, y, z);
  group.add(piece.object);
}

function createNetGeometry(): BufferGeometry {
  const segmentCount = NET_STRANDS * (NET_POINTS - 1);
  const positions = new Float32Array(segmentCount * 2 * 3);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  return geometry;
}

function createNetLines(geometry: BufferGeometry): { ink: LineSegments; cord: LineSegments } {
  const ink = new LineSegments(geometry, new LineBasicMaterial({ color: "#17120f", transparent: true, opacity: 0.86 }));
  const cord = new LineSegments(geometry, new LineBasicMaterial({ color: "#f4e9d0", transparent: true, opacity: 1 }));
  cord.scale.setScalar(0.82);
  return { ink, cord };
}

export const createHoop: CreateHoop = (stage: StageContext): Hoop => {
  const root = new Group();
  root.name = "paper-hoop";
  const board = new Group();
  const rim = new Group();
  const stand = new Group();
  root.add(board, rim, stand);
  const pieces: Piece[] = [];
  const geometries: BufferGeometry[] = [];
  const boardPiece = stage.paper.piece({ shape: CARD_SHAPE, height: BOARD_HEIGHT, origin: [0.5, 1], flex: 4, thickness: 0.055, print: { paper: stage.palette.cream, stock: "cream", spots: [stage.palette.spot1, stage.palette.spot2, stage.palette.cream] } });
  pieces.push(boardPiece);
  addPiece(board, boardPiece, 0, 3.24, BOARD_Z);
  const paintSquare = stage.paper.piece({ shape: squareShape, height: 0.72, origin: [0.5, 1], flex: 2, thickness: 0.025, print: { paper: stage.palette.spot2, stock: "cream" } });
  pieces.push(paintSquare);
  addPiece(board, paintSquare, 0.01, 3.76, BOARD_Z + 0.045);
  const lowerPad = stage.paper.piece({ width: BOARD_WIDTH * 1.02, height: 0.22, origin: [0.5, 1], torn: ["left", "right"], thickness: 0.045, print: { paper: stage.palette.spot1, stock: "cream" } });
  pieces.push(lowerPad);
  addPiece(board, lowerPad, 0, 3.25, BOARD_Z + 0.055);
  const backArm = stage.paper.piece({ width: 0.22, height: 2.78, origin: [0.5, 1], flex: 3, thickness: 0.06, print: { paper: stage.palette.spot2, stock: "kraft" } });
  pieces.push(backArm);
  addPiece(stand, backArm, 0, 1.55, -1.18);
  const brace = stage.paper.piece({ width: 1.1, height: 0.18, origin: [0.5, 0.5], torn: ["top", "bottom"], thickness: 0.045, print: { paper: stage.palette.spot1, stock: "cream" } });
  pieces.push(brace);
  brace.object.rotation.y = Math.PI / 2;
  addPiece(stand, brace, 0, 2.48, -0.92);
  const base = stage.paper.piece({ width: 1.28, height: 0.27, origin: [0.5, 0.5], torn: ["left", "right"], thickness: 0.055, print: { paper: stage.palette.spot2, stock: "kraft" } });
  pieces.push(base);
  addPiece(stand, base, 0, 0.12, -1.18);

  const ringGeometry = new TorusGeometry(RIM_RADIUS, 0.052, 7, 24);
  const ringInk = stage.paper.cover(ringGeometry, { width: 0.98, height: 0.98, print: { paper: stage.palette.ink, stock: "black" }, castShadow: true, receiveShadow: false });
  geometries.push(ringGeometry);
  rim.add(ringInk.object);
  const ringGeometryFace = new TorusGeometry(RIM_RADIUS, 0.038, 7, 24);
  const ringFace = stage.paper.cover(ringGeometryFace, { width: 0.94, height: 0.94, print: { paper: stage.palette.spot1, stock: "cream" }, castShadow: true, receiveShadow: false });
  geometries.push(ringGeometryFace);
  ringFace.object.position.z = 0.034;
  rim.add(ringFace.object);
  pieces.push(ringInk, ringFace);
  rim.position.set(0, RIM_HEIGHT, 0);
  const netGeometry = createNetGeometry();
  const lines = createNetLines(netGeometry);
  rim.add(lines.ink, lines.cord);
  geometries.push(netGeometry);

  const x = new Float32Array(NET_STRANDS * NET_POINTS);
  const y = new Float32Array(NET_STRANDS * NET_POINTS);
  const z = new Float32Array(NET_STRANDS * NET_POINTS);
  const vx = new Float32Array(x.length);
  const vy = new Float32Array(y.length);
  const vz = new Float32Array(z.length);
  const anchorX = new Float32Array(NET_STRANDS);
  const anchorZ = new Float32Array(NET_STRANDS);
  const read = (array: Float32Array, index: number): number => array[index] ?? 0;
  for (let strand = 0; strand < NET_STRANDS; strand++) {
    const angle = (strand / NET_STRANDS) * Math.PI * 2;
    anchorX[strand] = Math.cos(angle) * (RIM_RADIUS - 0.025);
    anchorZ[strand] = Math.sin(angle) * (RIM_RADIUS - 0.025);
    for (let point = 0; point < NET_POINTS; point++) {
      const index = strand * NET_POINTS + point;
      const share = point / (NET_POINTS - 1);
      x[index] = read(anchorX, strand) * (1 - share) + read(anchorX, strand) * 0.32 * share;
      z[index] = read(anchorZ, strand) * (1 - share) + read(anchorZ, strand) * 0.32 * share;
      y[index] = -share * NET_LENGTH;
    }
  }
  const boardKickX: Spring = springAt();
  const boardKickZ: Spring = springAt();
  const rimKick: Spring = springAt();
  let netAccumulator = 0;
  let wavePower = 0;
  let waveAge = 10;
  let riseShare = 1;
  let pullShare = 0;
  let dressed = stage.palette;

  const writeNet = (): void => {
    const positions = netGeometry.getAttribute("position") as BufferAttribute;
    let cursor = 0;
    for (let strand = 0; strand < NET_STRANDS; strand++) {
      for (let point = 0; point < NET_POINTS - 1; point++) {
        const a = strand * NET_POINTS + point;
        const b = a + 1;
        positions.setXYZ(cursor++, read(x, a), read(y, a), read(z, a));
        positions.setXYZ(cursor++, read(x, b), read(y, b), read(z, b));
      }
    }
    positions.needsUpdate = true;
  };

  const stepNet = (seconds: number): void => {
    waveAge += seconds;
    const wave = wavePower * Math.exp(-waveAge * 4.8);
    for (let strand = 0; strand < NET_STRANDS; strand++) {
      for (let point = 1; point < NET_POINTS; point++) {
        const index = strand * NET_POINTS + point;
        const share = point / (NET_POINTS - 1);
        const phase = strand * 0.51 + point * 0.92;
        const targetX = read(anchorX, strand) * (1 - share) + read(anchorX, strand) * 0.32 * share + Math.sin(phase + waveAge * 5.4) * wave * share;
        const targetZ = read(anchorZ, strand) * (1 - share) + read(anchorZ, strand) * 0.32 * share + Math.cos(phase + waveAge * 5.4) * wave * share;
        const targetY = -share * NET_LENGTH + Math.sin(waveAge * 8 - point * 0.9) * wave * (1 - share * 0.18);
        vx[index]! += (targetX - read(x, index)) * 34 * seconds;
        vy[index]! += (targetY - read(y, index)) * 34 * seconds;
        vz[index]! += (targetZ - read(z, index)) * 34 * seconds;
        const damping = Math.exp(-10 * seconds);
        vx[index]! *= damping; vy[index]! *= damping; vz[index]! *= damping;
        x[index]! += vx[index]! * seconds; y[index]! += vy[index]! * seconds; z[index]! += vz[index]! * seconds;
      }
      x[strand * NET_POINTS] = read(anchorX, strand);
      y[strand * NET_POINTS] = 0;
      z[strand * NET_POINTS] = read(anchorZ, strand);
      for (let point = 1; point < NET_POINTS; point++) {
        const previous = strand * NET_POINTS + point - 1;
        const current = strand * NET_POINTS + point;
        const dx = read(x, current) - read(x, previous);
        const dy = read(y, current) - read(y, previous);
        const dz = read(z, current) - read(z, previous);
        const distance = Math.max(0.001, Math.hypot(dx, dy, dz));
        const length = NET_LENGTH / (NET_POINTS - 1);
        const correction = (distance - length) / distance;
        x[current]! -= dx * correction; y[current]! -= dy * correction; z[current]! -= dz * correction;
      }
    }
    wavePower = Math.max(0, wavePower - seconds * 0.02);
    writeNet();
  };

  const dress = (palette: Palette, round: number): void => {
    dressed = palette;
    const wear = Math.min(1, Math.max(0, (round - 1) / 6));
    boardPiece.print({ paper: palette.cream, spots: [palette.spot1, palette.spot2, palette.cream], lift: wear * 0.06 });
    paintSquare.print({ paper: palette.spot2 });
    lowerPad.print({ paper: palette.spot1 });
    backArm.print({ paper: palette.spot2 });
    brace.print({ paper: palette.spot1 });
    base.print({ paper: palette.spot2 });
    ringInk.print({ paper: palette.ink });
    ringFace.print({ paper: palette.spot1 });
  };

  const hoop: Hoop = {
    root,
    dress,
    rise(share) {
      riseShare = Math.min(1, Math.max(0, share));
      const fold = 1 - riseShare;
      board.rotation.x = -fold * 1.15;
      board.rotation.z = -0.025 * riseShare;
      board.position.y = -fold * 1.46;
      stand.rotation.x = -fold * 0.7;
      stand.position.y = -fold * 0.12;
      rim.rotation.x = -fold * 0.9;
      rim.position.y = RIM_HEIGHT * riseShare;
      lines.ink.visible = riseShare > 0.02;
      lines.cord.visible = riseShare > 0.02;
    },
    swish(power) {
      wavePower = Math.min(1, Math.max(wavePower, power));
      waveAge = 0;
      stage.wake(1.1);
    },
    rattle(power, at) {
      const amount = Math.min(1, Math.max(0, power));
      boardKickX.speed += (at?.x ?? 0) * amount * 5 + amount * 2.4;
      boardKickZ.speed += (at?.z ?? 0) * amount * 4 - amount * 1.2;
      rimKick.speed += amount * 2.6;
      stage.wake(0.75);
    },
    pull(amount) {
      pullShare = Math.min(1, Math.max(0, amount));
      stage.wake(0.6);
    },
    update(clock) {
      const seconds = Math.min(0.1, Math.max(0, clock.delta));
      const boardX = spring(boardKickX, 0, 25, seconds);
      const boardZ = spring(boardKickZ, 0, 22, seconds);
      const rimBend = spring(rimKick, 0, 19, seconds);
      board.rotation.x = -((1 - riseShare) * 1.15) + boardX * 0.035;
      board.rotation.z = -0.025 * riseShare + boardZ * 0.03;
      rim.rotation.x = -((1 - riseShare) * 0.9) + pullShare * 0.18 + rimBend * 0.07;
      rim.rotation.z = boardX * 0.018;
      netAccumulator = Math.min(0.25, netAccumulator + seconds);
      let steps = 0;
      while (netAccumulator >= NET_STEP && steps < 30) { stepNet(NET_STEP); netAccumulator -= NET_STEP; steps++; }
      if (steps > 0 || wavePower > 0.02 || Math.abs(boardKickX.speed) > 0.02 || Math.abs(boardKickZ.speed) > 0.02) stage.wake(0.2);
      void dressed;
    },
    dispose() {
      for (const piece of pieces) piece.dispose();
      for (const geometry of geometries) geometry.dispose();
      (lines.ink.material as LineBasicMaterial).dispose();
      (lines.cord.material as LineBasicMaterial).dispose();
      root.removeFromParent();
    },
  };
  hoop.dress(stage.palette, 1);
  hoop.rise(1);
  return hoop;
};
