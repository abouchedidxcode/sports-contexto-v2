import {
  BufferAttribute, BufferGeometry, Group, LineBasicMaterial, LineSegments, Points, PointsMaterial, TorusGeometry,
  Vector3,
} from "three";
import type { CreateHoop, Hoop } from "../contract/parts";
import { BOARD_Z, RIM_HEIGHT, RIM_RADIUS } from "../contract/court";
import type { Palette } from "../contract/palettes";
import type { Piece, CutShape } from "../contract/paper";
import type { StageClock, StageContext } from "../contract/engine";
import { spring, springAt, type Spring } from "../engine/spring";
import { createFrameGeometry, createRayGeometry, createRibbonGeometry, createUShapeGeometry, writeRibbonGeometry } from "./geometry";

const BOARD_BOTTOM = 2.75;
const NET_STRANDS = 12;
const NET_POINTS = 8;
const NET_STEP = 1 / 120;
const NET_LENGTH = 1.1;
const NET_RADIUS = 0.39;
const NET_BOTTOM_FACTOR = 0.58;
const INK = "#17120f";

interface HoopPiece extends Piece { readonly object: Piece["object"] }
interface BoardVariant { readonly width: number; readonly height: number; readonly shape: CutShape; readonly dark: boolean; readonly pad: boolean }

const boardShape = (round: number): CutShape => {
  if (round === 2) return { aspect: 1.62, outline: [[0.5, 0], [0.98, 0.2], [1, 1], [0.02, 1], [0.04, 0.2]] };
  if (round === 6) return { aspect: 1.66, outline: [[0.04, 0.04], [0.96, 0], [1, 0.94], [0.06, 1], [0, 0.5]] };
  return { aspect: round === 3 ? 1.48 : 1.72, outline: [[0.02, 0.03], [0.98, 0], [1, 0.96], [0.05, 1], [0, 0.48]] };
};

function variantFor(round: number): BoardVariant {
  return {
    width: round === 4 || round === 7 ? 3.05 : round === 3 ? 2.62 : 2.86,
    height: round === 3 ? 1.68 : 1.82,
    shape: boardShape(round),
    dark: round === 6,
    pad: round === 4 || round === 5 || round === 7,
  };
}

function addPiece(parent: Group, piece: HoopPiece, x: number, y: number, z: number): void {
  piece.object.position.set(x, y, z);
  parent.add(piece.object);
}

function setBoardLook(variant: BoardVariant, palette: Palette, boardBack: Piece, boardInk: Piece, boardFace: Piece): void {
  boardBack.print({ paper: variant.dark ? palette.ink : palette.cream, stock: variant.dark ? "black" : "cream" });
  boardInk.print({ paper: variant.dark ? palette.spot1 : palette.ink, stock: variant.dark ? "cream" : "black" });
  boardFace.print({ paper: variant.dark ? palette.night : palette.cream, stock: variant.dark ? "black" : "cream" });
}

export const createHoop: CreateHoop = (stage: StageContext): Hoop => {
  const root = new Group();
  root.name = "paper-hoop";
  const board = new Group();
  const rim = new Group();
  const ring = new Group();
  const net = new Group();
  const stand = new Group();
  root.add(board, rim, stand);
  rim.add(ring, net);
  const pieces: Piece[] = [];
  const geometries: BufferGeometry[] = [];
  const materials: Array<LineBasicMaterial | PointsMaterial> = [];
  const first = variantFor(4);
  const boardBack = stage.paper.piece({ shape: first.shape, height: first.height + 0.12, origin: [0.5, 1], flex: 4, thickness: 0.08, print: { paper: stage.palette.cream, stock: "cream" } });
  const boardInk = stage.paper.piece({ shape: first.shape, height: first.height + 0.06, origin: [0.5, 1], flex: 4, thickness: 0.06, print: { paper: stage.palette.ink, stock: "black" } });
  const boardFace = stage.paper.piece({ shape: first.shape, height: first.height, origin: [0.5, 1], flex: 4, thickness: 0.055, print: { paper: stage.palette.cream, stock: "cream" } });
  pieces.push(boardBack, boardInk, boardFace);
  addPiece(board, boardBack, 0, BOARD_BOTTOM + 0.05, BOARD_Z - 0.04);
  addPiece(board, boardInk, 0, BOARD_BOTTOM + 0.03, BOARD_Z - 0.005);
  addPiece(board, boardFace, 0, BOARD_BOTTOM, BOARD_Z + 0.02);

  const frameInkGeometry = createFrameGeometry(1.28, 0.82, 0.11);
  const frameSpotGeometry = createFrameGeometry(1.18, 0.72, 0.065);
  const frameInk = stage.paper.cover(frameInkGeometry, { width: 1.28, height: 0.82, print: { paper: stage.palette.ink, stock: "black" } });
  const frameSpot = stage.paper.cover(frameSpotGeometry, { width: 1.18, height: 0.72, print: { paper: stage.palette.spot1, stock: "cream" } });
  pieces.push(frameInk, frameSpot); geometries.push(frameInkGeometry, frameSpotGeometry);
  frameInk.object.position.set(0, BOARD_BOTTOM + 0.56, BOARD_Z + 0.075);
  frameSpot.object.position.set(0, BOARD_BOTTOM + 0.37, BOARD_Z + 0.095);
  frameInk.object.position.y = BOARD_BOTTOM + 0.32;
  board.add(frameInk.object, frameSpot.object);

  const bracket = stage.paper.piece({ width: 0.38, height: 0.16, origin: [0.5, 1], thickness: 0.045, print: { paper: stage.palette.spot1, stock: "cream" } });
  pieces.push(bracket); addPiece(board, bracket, 0, BOARD_BOTTOM + 0.14, BOARD_Z + 0.12);

  const padInkGeometry = createUShapeGeometry(3.02, 0.5, 0.44, 0.24);
  const padSpotGeometry = createUShapeGeometry(2.86, 0.43, 0.38, 0.2);
  const padInk = stage.paper.cover(padInkGeometry, { width: 3.02, height: 0.5, print: { paper: stage.palette.ink, stock: "black" } });
  const padSpot = stage.paper.cover(padSpotGeometry, { width: 2.86, height: 0.43, print: { paper: stage.palette.spot2, stock: "cream" } });
  pieces.push(padInk, padSpot); geometries.push(padInkGeometry, padSpotGeometry);
  padInk.object.position.set(0, BOARD_BOTTOM - 0.02, BOARD_Z + 0.07);
  padSpot.object.position.set(0, BOARD_BOTTOM + 0.01, BOARD_Z + 0.09);
  board.add(padInk.object, padSpot.object);

  const scratches = new BufferGeometry();
  scratches.setAttribute("position", new BufferAttribute(new Float32Array([-1.1, 1.12, 0, -0.72, 0.96, 0, -0.98, 0.82, 0, -0.52, 0.72, 0]), 3));
  const scratchMaterial = new LineBasicMaterial({ color: INK, transparent: true, opacity: 0.34 });
  const scratchLines = new LineSegments(scratches, scratchMaterial); scratchLines.position.set(0, BOARD_BOTTOM, BOARD_Z + 0.11); board.add(scratchLines); geometries.push(scratches); materials.push(scratchMaterial);
  const dots = new BufferGeometry();
  const dotPositions: number[] = [];
  for (let row = 0; row < 5; row++) for (let col = 0; col < 7; col++) dotPositions.push(-1.22 + col * 0.07, BOARD_BOTTOM + 1.28 + row * 0.07, BOARD_Z + 0.11);
  dots.setAttribute("position", new BufferAttribute(new Float32Array(dotPositions), 3));
  const dotMaterial = new PointsMaterial({ color: INK, size: 0.024, transparent: true, opacity: 0.38, sizeAttenuation: true });
  const halftone = new Points(dots, dotMaterial); board.add(halftone); geometries.push(dots); materials.push(dotMaterial);

  const standShape: CutShape = { aspect: 0.5, outline: [[0.26, 0], [0.74, 0], [0.94, 1], [0.06, 1]] };
  const standInk = stage.paper.piece({ shape: standShape, height: 2.62, origin: [0.5, 1], flex: 3, thickness: 0.07, print: { paper: stage.palette.ink, stock: "black" } });
  const standFace = stage.paper.piece({ shape: standShape, height: 2.52, origin: [0.5, 1], flex: 3, thickness: 0.055, print: { paper: stage.palette.spot2, stock: "kraft" } });
  const footInk = stage.paper.piece({ width: 1.7, height: 0.46, origin: [0.5, 1], torn: ["left", "right"], thickness: 0.075, print: { paper: stage.palette.ink, stock: "black" } });
  const footFace = stage.paper.piece({ width: 1.58, height: 0.37, origin: [0.5, 1], torn: ["left", "right"], thickness: 0.055, print: { paper: stage.palette.spot2, stock: "kraft" } });
  pieces.push(standInk, standFace, footInk, footFace);
  addPiece(stand, standInk, 0, 0.22, BOARD_Z - 0.03); addPiece(stand, standFace, 0, 0.26, BOARD_Z + 0.02);
  addPiece(stand, footInk, 0, 0.04, BOARD_Z - 0.05); addPiece(stand, footFace, 0, 0.08, BOARD_Z + 0.04);

  const ringInkGeometry = new TorusGeometry(RIM_RADIUS + 0.055, 0.052, 7, 28);
  const ringFaceGeometry = new TorusGeometry(RIM_RADIUS, 0.038, 7, 28);
  const ringInk = stage.paper.cover(ringInkGeometry, { width: 1.05, height: 1.05, print: { paper: stage.palette.ink, stock: "black" }, castShadow: true });
  const ringFace = stage.paper.cover(ringFaceGeometry, { width: 0.94, height: 0.94, print: { paper: stage.palette.spot1, stock: "cream" }, castShadow: true });
  pieces.push(ringInk, ringFace); geometries.push(ringInkGeometry, ringFaceGeometry);
  ringInk.object.rotation.x = Math.PI / 2; ringFace.object.rotation.x = Math.PI / 2; ringFace.object.position.y = 0.01; ring.add(ringInk.object, ringFace.object);
  rim.position.set(0, RIM_HEIGHT, 0);

  const netSegmentCount = NET_STRANDS * (NET_POINTS - 1) * 2;
  const netInkGeometry = createRibbonGeometry(netSegmentCount);
  const netCordGeometry = createRibbonGeometry(netSegmentCount);
  const netInk = stage.paper.cover(netInkGeometry, { width: 0.9, height: NET_LENGTH, print: { paper: stage.palette.ink, stock: "black" }, castShadow: false, receiveShadow: false });
  const netCord = stage.paper.cover(netCordGeometry, { width: 0.9, height: NET_LENGTH, print: { paper: "#fff7e5", stock: "cream" }, castShadow: false, receiveShadow: false });
  netInk.object.renderOrder = 1; netCord.object.renderOrder = 2; net.add(netInk.object, netCord.object); pieces.push(netInk, netCord); geometries.push(netInkGeometry, netCordGeometry);
  const points = new Array<number>(NET_STRANDS * NET_POINTS * 3).fill(0);
  const anchors = new Array<Vector3>(NET_STRANDS);
  for (let strand = 0; strand < NET_STRANDS; strand++) {
    const angle = strand / NET_STRANDS * Math.PI * 2;
    anchors[strand] = new Vector3(Math.cos(angle) * NET_RADIUS, 0, Math.sin(angle) * NET_RADIUS);
    for (let point = 0; point < NET_POINTS; point++) {
      const share = point / (NET_POINTS - 1); const index = (strand * NET_POINTS + point) * 3; const anchor = anchors[strand]!;
      points[index] = anchor.x * (1 - share) + anchor.x * NET_BOTTOM_FACTOR * share;
      points[index + 1] = -share * NET_LENGTH;
      points[index + 2] = anchor.z * (1 - share) + anchor.z * NET_BOTTOM_FACTOR * share;
    }
  }
  writeRibbonGeometry(netInkGeometry, points, 0.066, 0); writeRibbonGeometry(netCordGeometry, points, 0.042, 0.006); netInkGeometry.computeVertexNormals(); netCordGeometry.computeVertexNormals();
  const boardKickX: Spring = springAt(); const boardKickZ: Spring = springAt(); const rimKick: Spring = springAt(); const pullSpring: Spring = springAt();
  let netAccumulator = 0; let wavePower = 0; let waveAge = 10; let riseShare = 1; let pullTarget = 0; let round = 4;
  const updateNet = (seconds: number): void => {
    waveAge += seconds; const wave = wavePower * Math.exp(-waveAge * 4.2) * 0.22; const flip = wavePower * Math.max(0, 1 - waveAge / 0.9) * 0.3;
    for (let strand = 0; strand < NET_STRANDS; strand++) {
      const anchor = anchors[strand]!; const next = anchors[(strand + 1) % NET_STRANDS]!;
      for (let point = 1; point < NET_POINTS; point++) {
        const share = point / (NET_POINTS - 1); const index = (strand * NET_POINTS + point) * 3; const phase = strand * 0.51 + point * 0.79;
        const targetX = anchor.x * (1 - share) + anchor.x * NET_BOTTOM_FACTOR * share + Math.sin(phase + waveAge * 5.4) * wave * share;
        const targetZ = anchor.z * (1 - share) + anchor.z * NET_BOTTOM_FACTOR * share + Math.cos(phase + waveAge * 5.4) * wave * share;
        const scallop = point === NET_POINTS - 1 ? (strand % 2) * 0.055 : 0;
        const targetY = -share * NET_LENGTH - scallop - Math.sin(waveAge * 9 - point) * wave * (1 - share * 0.2);
        points[index] = targetX; points[index + 1] = targetY; points[index + 2] = targetZ;
        if (flip > 0.01) { points[index] = (points[index] ?? 0) + next.x * flip * share * 0.5; points[index + 2] = (points[index + 2] ?? 0) + next.z * flip * share * 0.5; }
      }
    }
    writeRibbonGeometry(netInkGeometry, points, 0.066, 0); writeRibbonGeometry(netCordGeometry, points, 0.042, 0.006); wavePower = Math.max(0, wavePower - seconds * 0.03);
  };
  const dress = (palette: Palette, nextRound: number): void => {
    round = Math.min(7, Math.max(1, nextRound)); const variant = variantFor(round);
    boardBack.recut(variant.shape, { height: variant.height + 0.12, origin: [0.5, 1] }); boardFace.recut(variant.shape, { height: variant.height, origin: [0.5, 1] });
    boardBack.object.position.y = BOARD_BOTTOM + 0.05; boardFace.object.position.y = BOARD_BOTTOM;
    boardInk.recut(variant.shape, { height: variant.height + 0.06, origin: [0.5, 1] });
    boardInk.object.position.y = BOARD_BOTTOM + 0.03;
    setBoardLook(variant, palette, boardBack, boardInk, boardFace); frameSpot.print({ paper: palette.spot1 }); padSpot.print({ paper: palette.spot2 });
    rays?.print({ paper: palette.spot1 });
    standInk.print({ paper: palette.ink, stock: "black" }); standFace.print({ paper: palette.spot2, stock: round === 3 ? "wood" : "kraft" }); footInk.print({ paper: palette.ink, stock: "black" }); footFace.print({ paper: palette.spot2, stock: "kraft" });
    ringInk.print({ paper: palette.ink }); ringFace.print({ paper: palette.spot1 });
    board.scale.set(variant.width / first.width, variant.height / first.height, 1); frameInk.object.position.y = BOARD_BOTTOM + 0.32; frameSpot.object.position.y = BOARD_BOTTOM + 0.37; bracket.print({ paper: palette.spot1 });
    padInk.object.visible = variant.pad; padSpot.object.visible = variant.pad; halftone.visible = round === 4 || round === 7; scratchLines.visible = round !== 6;
    stand.scale.set(round === 3 ? 0.76 : round === 2 ? 0.9 : 1, 1, 1); footFace.object.scale.x = round === 5 ? 1.16 : 1; footInk.object.scale.x = round === 5 ? 1.16 : 1;
    net.scale.set(1, round === 1 ? 0.86 : round === 2 ? 0.94 : 1, 1); net.rotation.z = round === 2 ? 0.03 : 0;
  };
  const raysGeometry = createRayGeometry(3.2, 1.95, 14); const rays = stage.paper.cover(raysGeometry, { width: 5.4, height: 4.2, print: { paper: stage.palette.spot1, stock: "cream" }, castShadow: false });
  pieces.push(rays); geometries.push(raysGeometry); rays.object.position.set(0, BOARD_BOTTOM - 0.18, BOARD_Z - 0.09); board.add(rays.object); rays.object.visible = false;
  const hoop: Hoop = {
    root,
    dress,
    rise(share) { riseShare = Math.min(1.12, Math.max(0, share)); const boardShare = Math.min(1, Math.max(0, (riseShare - 0.17) / 0.83)); const netShare = Math.min(1, Math.max(0, (riseShare - 0.5) / 0.5)); board.rotation.x = -(1 - boardShare) * 1.12; board.rotation.z = -(1 - boardShare) * 0.06; board.position.y = -(1 - boardShare) * 1.28; stand.rotation.x = -(1 - boardShare) * 0.62; stand.position.y = -(1 - boardShare) * 0.12; rim.rotation.x = -(1 - netShare) * 0.48; rim.position.y = RIM_HEIGHT * netShare; net.visible = netShare > 0.02; },
    swish(power) { wavePower = Math.max(wavePower, Math.min(1, Math.max(0, power))); waveAge = 0; stage.wake(1.3); },
    rattle(power, at) { const amount = Math.min(1, Math.max(0, power)); boardKickX.speed += (at?.x ?? 0) * amount * 5 + amount * 2.4; boardKickZ.speed += (at?.z ?? 0) * amount * 4 - amount * 1.2; rimKick.speed += amount * 2.8; stage.wake(0.8); },
    pull(amount) { pullTarget = Math.min(1, Math.max(0, amount)); pullSpring.speed += pullTarget > pullSpring.at ? 2.4 : -4.8; stage.wake(0.8); },
    update(clock: StageClock) { const seconds = Math.min(0.1, Math.max(0, clock.delta)); const boardX = spring(boardKickX, 0, 25, seconds); const boardZ = spring(boardKickZ, 0, 22, seconds); const rimBend = spring(rimKick, 0, 19, seconds); const pull = spring(pullSpring, pullTarget, 16, seconds); board.rotation.x = -(1 - Math.min(1, riseShare)) * 1.12 + boardX * 0.035; board.rotation.z = -(1 - Math.min(1, riseShare)) * 0.06 + pull * 0.34 + boardZ * 0.03; stand.rotation.x = -(1 - Math.min(1, riseShare)) * 0.62; stand.rotation.z = pull * 0.14; rim.rotation.x = -(1 - Math.min(1, riseShare)) * 0.48 - pull * 0.42 + rimBend * 0.07; rim.rotation.z = pull * 0.22 + boardX * 0.018; netAccumulator += seconds; let steps = 0; while (netAccumulator >= NET_STEP && steps < 30) { updateNet(NET_STEP); netAccumulator -= NET_STEP; steps++; } if (round === 7) rays.object.visible = riseShare > 0.8; if (wavePower > 0.02 || Math.abs(boardKickX.speed) > 0.02 || Math.abs(boardKickZ.speed) > 0.02 || Math.abs(rimKick.speed) > 0.02 || Math.abs(pullSpring.speed) > 0.02) stage.wake(0.2); },
    dispose() { for (const piece of pieces) piece.dispose(); for (const geometry of geometries) geometry.dispose(); for (const material of materials) material.dispose(); root.removeFromParent(); },
  };
  hoop.dress(stage.palette, 4); hoop.rise(1); return hoop;
};
