import { CustomBlending, DoubleSide, Mesh, OneMinusSrcAlphaFactor, ShaderMaterial, SrcAlphaFactor, Vector2, Vector3, Vector4, type IUniform } from "three";
import type { Palette, StageClock, Vec3, Zone } from "../../contract";
import { BASELINE_Z, COURT_HALF_WIDTH } from "../../contract";
import { follow, leafShader, type Leaf } from "../book/leaf";
import { FREE_Z, HEM, outerOf, SHEET_COUNT, SHEET_STEP, SHEETS, SPINE_Z, WING_X } from "../layout";
import { rgb } from "../print/colour";
import { backUniforms, dressBack } from "../print/back";
import type { Shade } from "../print/shade";
import { courtDesign, DRAWINGS, FLOOR_KINDS } from "./designs";
import { COURT_FRAGMENT, INKS } from "./print";
import { courtGeometry, reachOf, turnOf } from "./sheets";
import { COURT_SHADOW, COURT_VERTEX } from "./surface";
import { createTears, ROW, ROWS, type Tears } from "./tears";

const DENTS = 6;
/** Seconds a band takes to wake. */
const WAKING = 0.75;

export interface Court {
  readonly mesh: Mesh;
  dress(palette: Palette, round: number): void;
  /** Follow the bending of this page. */
  bind(page: Leaf): void;
  /** Print the back of the page in the colours of what comes next. `flaps`: the page has flaps this far from the middle and no wall on its back. */
  announce(palette: Palette, flaps?: number): void;
  /** Paper is on its way: it throws a real shadow until this is called with false. */
  moving(yes: boolean): void;
  /** Wake every band up to this one. `now` skips the show. */
  reach(zone: Zone | null, now?: boolean): void;
  stomp(at: Vector3 | Vec3, power: number): void;
  heat(level: number): void;
  floorAt(x: number, z: number): number;
  /** The torn bands on their way in: 0 still off the page, 1 in place. Far ones first. */
  slide(share: number): void;
  /** The dark in front of a page that is just being lifted: distance from the binding and strength. */
  gloom(lean: number, distance: number, strength: number): void;
  update(clock: StageClock): void;
  dispose(): void;
}

const ZONE_SHEET: Record<Zone, number> = { far: 0, deep: 1, three: 2, midrange: 3, paint: 4, rim: 5, target: 5 };
const vectors = (count: number): Vector3[] => Array.from({ length: count }, () => new Vector3());

export function createCourt(shade: Shade): Court {
  const outers = SHEETS.map((_, sheet) => outerOf(sheet));
  const lengths = Array.from({ length: ROWS }, (_, row) => (row === ROW.page || row >= SHEET_COUNT ? 30 : Math.PI * 2 * (outers[row] ?? 5)));
  let tears: Tears = createTears(1, lengths, Array.from({ length: ROWS }, () => 1));
  const wake = new Array<number>(SHEET_COUNT).fill(0);
  const goal = new Array<number>(SHEET_COUNT).fill(0);
  const dents = Array.from({ length: DENTS }, () => new Vector4());
  const slides = Array.from({ length: SHEET_COUNT }, () => new Vector2());
  let next = 0;
  let heat = 0;

  const back = backUniforms();
  const uniforms: { [name: string]: IUniform } = {
    ...shade.uniforms,
    uTears: { value: tears.texture }, uOuter: { value: outers }, uWake: { value: wake }, uAir: { value: new Vector4() }, uDents: { value: dents },
    uInkA: { value: vectors(INKS) }, uInkB: { value: vectors(INKS) }, uStyle: { value: Array.from({ length: INKS }, () => new Vector4()) },
    uFloor: { value: new Vector4(0, 0.56, 0, 0) }, uRays: { value: 24 }, uCracks: { value: Array.from({ length: 3 }, () => new Vector4()) }, uCream: { value: new Vector3(1, 1, 1) }, uTorn: { value: new Vector2() },
    uSlide: { value: slides }, uGloom: { value: new Vector4(0, 1, 0, 0) }, uMiddle: { value: 100 }, ...back,
  };
  const material = new ShaderMaterial({
    uniforms, vertexShader: COURT_VERTEX(leafShader()), fragmentShader: COURT_FRAGMENT(shade.glsl), transparent: true, side: DoubleSide,
    blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor,
  });
  const shadow = new ShaderMaterial({ uniforms, vertexShader: COURT_VERTEX(leafShader(), true), fragmentShader: COURT_SHADOW, side: DoubleSide });
  const geometry = courtGeometry();
  const mesh = new Mesh(geometry, material);
  mesh.customDepthMaterial = shadow;
  mesh.name = "court";
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;

  return {
    mesh,
    dress(palette, round) {
      const design = courtDesign(round, palette);
      tears.dispose();
      tears = createTears(round * 11 + 3, lengths, [...design.rips, 0.8, 1]);
      (uniforms.uTears as IUniform).value = tears.texture;
      design.bands.forEach((band, i) => {
        (uniforms.uInkA?.value as Vector3[])[i]?.set(...rgb(band.ink));
        (uniforms.uInkB?.value as Vector3[])[i]?.set(...rgb(band.other));
        (uniforms.uStyle?.value as Vector4[])[i]?.set(band.boards, band.grain, DRAWINGS[band.drawing ?? "none"], band.strength ?? 0);
      });
      (uniforms.uFloor?.value as Vector4).set(FLOOR_KINDS[design.floor], design.board, round * 3.7, round * 1.9);
      (uniforms.uRays as IUniform).value = design.rays;
      design.cracks.forEach((crack, i) => (uniforms.uCracks?.value as Vector4[])[i]?.set(...crack));
      (uniforms.uCream?.value as Vector3).set(...rgb(palette.cream));
      (uniforms.uTorn?.value as Vector2).set(...design.torn);
      wake.fill(0);
      goal.fill(0);
      for (const dent of dents) dent.set(0, 0, 0, 0);
    },
    bind(page) { follow(uniforms, page); },
    announce(palette, flaps = 0) { dressBack(back, palette); back.uHem.value = flaps > 0 ? 0 : HEM; (uniforms.uMiddle as IUniform).value = flaps > 0 ? flaps : 100; },
    moving(yes) {
      mesh.castShadow = yes;
      /* The kit redraws its shadows when a caster has moved. Bending cannot be seen from outside, a hair's breadth can. */
      mesh.position.y = yes && mesh.position.y === 0 ? 1e-5 : 0;
    },
    reach(zone, now = false) {
      const top = zone === null ? -1 : ZONE_SHEET[zone];
      for (let i = 0; i < SHEET_COUNT; i++) { goal[i] = i <= top ? 1 : 0; if (now || zone === null) wake[i] = goal[i] ?? 0; }
    },
    stomp(at, power) {
      const [x, z] = Array.isArray(at) ? [at[0] as number, at[2] as number] : [(at as Vector3).x, (at as Vector3).z];
      dents[next]?.set(x, z, Math.min(1, Math.max(0, power)), 0);
      next = (next + 1) % DENTS;
    },
    heat(level) { heat = level; },
    floorAt(x, z) {
      if (Math.abs(x) > WING_X || z > FREE_Z) return 0;
      if (Math.abs(x) > COURT_HALF_WIDTH || z < BASELINE_Z) return 0;
      for (let sheet = SHEET_COUNT - 1; sheet > 0; sheet--) {
        const share = turnOf(x, z);
        const inside = (outers[sheet] ?? 0) + tears.stray(sheet, share) - reachOf(sheet, x, z);
        if (inside < 0) continue;
        const raise = (0.018 + 0.1 * tears.lift(sheet, share)) * (0.5 + 0.75 * (wake[sheet] ?? 0));
        const lip = Math.min(1, Math.max(0, 1 - inside / 0.95));
        return sheet * SHEET_STEP + raise * lip * lip;
      }
      return 0;
    },
    slide(share) {
      for (let i = 1; i < SHEET_COUNT; i++) {
        /* Each band starts a beat after the one below it, shoots in, runs a little too far and comes back. */
        const start = (i - 1) * 0.12;
        const own = Math.min(1, Math.max(0, (share - start) / (1 - 0.12 * (SHEET_COUNT - 2))));
        const left = own >= 1 ? 0 : Math.pow(1 - own, 2.4) * 24 - Math.sin(own * Math.PI) * 0.5 * own;
        slides[i]?.set(own >= 1 ? 0 : Math.max(left, -0.4) || 0.0001, (1 - own) * (i % 2 ? 0.16 : -0.13));
      }
    },
    gloom(lean, distance, strength) { (uniforms.uGloom?.value as Vector4).set(Math.sin(lean), Math.cos(lean), distance + SPINE_Z * Math.cos(lean), strength); },
    update(clock) {
      (uniforms.uAir?.value as Vector4).set(clock.step, heat, 0, 0);
      for (let i = 0; i < SHEET_COUNT; i++) {
        const [from, to] = [wake[i] ?? 0, goal[i] ?? 0];
        /* Bands wake from the outside in, each a little after the one before. */
        const ready = i === 0 || (wake[i - 1] ?? 1) > 0.42 || to < from;
        if (from !== to && ready) wake[i] = to > from ? Math.min(to, from + clock.delta / WAKING) : Math.max(to, from - clock.delta / WAKING);
      }
      for (const dent of dents) if (dent.z > 0) dent.w += clock.delta;
    },
    dispose() { geometry.dispose(); material.dispose(); shadow.dispose(); tears.dispose(); mesh.removeFromParent(); },
  };
}
