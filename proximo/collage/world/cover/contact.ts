import { BufferAttribute, BufferGeometry, Color, LinearFilter, Mesh, NoBlending, NoColorSpace, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector4, WebGLRenderTarget, type IUniform, type Texture } from "three";
import { COVER_PALETTE, HEAD_HEIGHT, type Figure, type FigurePicture, type Move, type Point, type Rig, type StageContext } from "../../contract";
import type { PenInk } from "../pen/ink";
import { Pen } from "../pen/pen";
import type { Shade } from "../print/shade";
import type { HeadArt } from "./heads";
import type { Member } from "./people";
import { DRAWINGS } from "./stance";

/**
 * A contact sheet: every drawing of everybody on the cover, printed once, side by side in one picture. Afterwards the seven move by showing
 * another part of it, which costs nothing.
 */
export interface Sitter { member: Member; move: Move }
export interface Contact {
  readonly texture: Texture | null;
  /** Dots to a metre, and of the whole sheet. */
  readonly sharp: number;
  readonly width: number;
  readonly height: number;
  /** Room for all drawings of somebody: left, low, width and height in metres from the feet. */
  room(person: number): Vector4;
  /** Where a drawing is, as shares of the sheet. The first one stands in for one that is not printed yet, null when there is none at all. */
  cell(person: number, drawing: number): Vector4 | null;
  /** Everything is printed. */
  readonly complete: boolean;
  /** Another cover: other people, other places. `size` is page units to a metre, `sharp` the dots of the screen to a metre. */
  lay(sitters: readonly Sitter[], size: number, sharp: number): void;
  /** Prints this many drawings more. The first ones of everybody come first. */
  print(count: number): void;
  release(): void;
  restore(): void;
  dispose(): void;
}

const MOST_DOTS = 3_600_000;
const WIDEST = 4096;
/** Empty dots around every drawing, so that a soft shadow never picks up its neighbour. */
const GUTTER = 6;
/** Everything is composed twice as large, which gives smooth edges. */
const FINER = 2;

const COPY = {
  vertexShader: /* glsl */ `uniform vec2 uShare; varying vec2 vUv; void main() { vUv = uv * uShare; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }`,
  fragmentShader: /* glsl */ `uniform sampler2D uFrom; varying vec2 vUv; void main() { gl_FragColor = texture2D(uFrom, vUv); }`,
};

/** A body as it came from the figure maker, printed on black paper with a chalk line, in colour, or on newsprint. */
const bodyPrint = (shade: Shade, uniforms: { [name: string]: IUniform }): ShaderMaterial => new ShaderMaterial({
  uniforms: { ...shade.uniforms, ...uniforms }, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: /* glsl */ `
varying vec2 vUv;
varying vec2 vAt;
uniform float uSize;
void main() { vUv = uv; vAt = position.xz * uSize; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
${shade.glsl}
uniform sampler2D uFlats;
uniform sampler2D uInk;
uniform float uManner; // 0 black paper, 1 colour, 2 newsprint
uniform float uSize;
varying vec2 vUv;
varying vec2 vAt;
void main() {
  vec4 ink = texture2D(uInk, vUv), flats = texture2D(uFlats, vUv);
  if (ink.a < 0.01) discard;
  float line = ink.r / ink.a, dark = ink.g / ink.a;
  vec3 colour = flats.rgb / max(ink.a, 0.01);
  pkTouch(vAt);
  vec3 tone;
  if (uManner < 0.5) {
    /* The same black as the one nobody knows on the court. Chalk only where light would fall: the strokes that shade a body would turn it grey. */
    tone = pkBlack(0.9) * (1.0 + 0.30 * smoothstep(0.45, 0.05, dark));
    tone = mix(tone, vec3(0.64, 0.60, 0.51), smoothstep(0.40, 0.80, line) * (1.0 - smoothstep(0.25, 0.60, dark)) * 0.66);
  } else {
    if (uManner > 1.5) colour = vec3(dot(colour, vec3(0.3, 0.59, 0.11))) * vec3(1.02, 0.99, 0.93);
    tone = pkInk(pkPaper(vec3(0.95, 0.91, 0.82), 0.6), colour, 1.0);
    tone = pkScreen(tone, pkInkBlack, dark * 0.92, vAt, 0.085);
    tone = mix(tone, pkInkBlack, smoothstep(0.25, 0.75, line));
  }
  gl_FragColor = vec4(clamp(tone, 0.0, 1.0), ink.a);
}`,
});

/** Which way the head of a drawing points, clockwise, and where its chin is. */
function neck({ at, turn }: Rig): { x: number; y: number; angle: number } {
  const [x, y, z, w] = turn.head;
  return { x: at.head[0], y: -at.head[1], angle: Math.atan2(2 * (x * y - w * z), 1 - 2 * (x * x + z * z)) };
}

/** Everything somebody reaches in all of the drawings, with flesh, cloth and the border of the cut around the bones. */
function roomFor({ member: { bones }, move }: Sitter): Vector4 {
  const [low, high] = [[0, 0], [0, 0]] as [[number, number], [number, number]];
  const edge = 0.031 * bones.body + 0.06;
  const flesh = (joint: string): number => edge + (joint.startsWith("wrist") ? bones.hand : /^(toe|ankle)/.test(joint) ? bones.foot * 0.62 : 0.17 + bones.mass * 0.12);
  for (let i = 0; i < DRAWINGS; i++) {
    const { at } = move.pose(i, bones);
    for (const [joint, [x, y]] of Object.entries(at)) {
      const by = flesh(joint);
      low[0] = Math.min(low[0], x - by); high[0] = Math.max(high[0], x + by);
      low[1] = Math.min(low[1], y - by); high[1] = Math.max(high[1], y + by);
    }
    high[1] = Math.max(high[1], at.head[1] + HEAD_HEIGHT * 0.86 * 1.36 + edge);
  }
  low[1] = Math.max(low[1], -0.2);
  return new Vector4(low[0], low[1], high[0] - low[0], high[1] - low[1]);
}

function wear(pen: Pen, head: HeadArt, at: { x: number; y: number; angle: number }, cut: boolean): void {
  const flat = (points: readonly Point[]): Point[] => points.map(([x, y]): Point => [x, -y]);
  pen.within(at.x, at.y, at.angle + head.tilt, 1, () => {
    if (cut) { pen.fill(flat(head.cut), { ink: COVER_PALETTE.cream }); return; }
    for (const { points, stuff } of head.patches) pen.fill(flat(points), stuff === "ink" ? { stuff: "black" } : stuff === "chalk" ? { stuff: "chalk", ink: "#9e9480" } : { ink: COVER_PALETTE.cream });
  });
}

export function createContact(stage: StageContext, shade: Shade, press: PenInk): Contact {
  const { renderer } = stage;
  const own: { [name: string]: IUniform } = { uFlats: { value: null }, uInk: { value: null }, uManner: { value: 0 }, uSize: { value: 1 } };
  const body = bodyPrint(shade, own);
  const copy = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({ ...COPY, uniforms: { uFrom: { value: null }, uShare: { value: [1, 1] } }, depthTest: false, depthWrite: false, blending: NoBlending }));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(0, 50, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  const scene = new Scene();
  const layers = [new Mesh(new BufferGeometry(), press.material), new Mesh(new BufferGeometry(), body), new Mesh(new BufferGeometry(), press.material)] as const;
  layers.forEach((mesh, order) => { mesh.renderOrder = order; mesh.frustumCulled = false; scene.add(mesh); });
  copy.frustumCulled = false;
  const ground = new Color();

  let sitters: readonly Sitter[] = [];
  let rooms: Vector4[] = [];
  let sheet: WebGLRenderTarget | null = null;
  let scratch: WebGLRenderTarget | null = null;
  let sharp = 100;
  /** Lower left corner and size of the first drawing of everybody, in dots. */
  let cells: { x: number; y: number; width: number; height: number }[] = [];
  let printed: number[] = [];
  /** Whoever is drawn at the moment. A body keeps its plates until the next one sits down. */
  let model: { person: number; figure: Figure } | null = null;

  const leave = (): void => { model?.figure.dispose(); model = null; };
  const release = (): void => { leave(); sheet?.dispose(); scratch?.dispose(); sheet = scratch = null; printed = sitters.map(() => 0); };

  const quad = ({ width, height, origin: [left, top] }: FigurePicture): BufferGeometry => {
    const geometry = new BufferGeometry();
    const [l, r, t, b] = [-left * width, (1 - left) * width, -top * height, (1 - top) * height];
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([l, 0, t, l, 0, b, r, 0, b, l, 0, t, r, 0, b, r, 0, t]), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1]), 2));
    return geometry;
  };

  const draw = (person: number, drawing: number): void => {
    const [sitter, room, cell] = [sitters[person], rooms[person], cells[person]];
    if (!sitter || !room || !cell || !sheet || !scratch) return;
    const { member, move } = sitter;
    if (model?.person !== person) { leave(); model = { person, figure: stage.figures.figure(member.look, member.bones, member.paint, "court") }; }
    const rig = move.pose(drawing, member.bones);
    const picture = model.figure.print(rig);
    const cut = (points: readonly Point[]): Point[] => points.map(([x, y]): Point => [(x - picture.origin[0]) * picture.width, (y - picture.origin[1]) * picture.height]);
    const [under, over] = [new Pen(), new Pen()];
    under.bends = over.bends = false;
    under.fill(cut(picture.shape.outline), { ink: COVER_PALETTE.cream }, (picture.shape.holes ?? []).map(cut));
    const at = neck(rig);
    wear(under, member.head, at, true);
    wear(over, member.head, at, false);
    [under.finish(), quad(picture), over.finish()].forEach((geometry, i) => { layers[i]?.geometry.dispose(); (layers[i] as Mesh).geometry = geometry; });
    (own.uFlats as IUniform).value = picture.flats;
    (own.uInk as IUniform).value = picture.ink;
    (own.uManner as IUniform).value = member.manner === "black" ? 0 : member.manner === "colour" ? 1 : 2;

    const [before, veil, { autoClear }] = [renderer.getRenderTarget(), renderer.getClearAlpha(), renderer];
    renderer.getClearColor(ground);
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = true;
    camera.left = room.x;
    camera.right = room.x + (scratch.width / FINER) / sharp;
    camera.bottom = room.y;
    camera.top = room.y + (scratch.height / FINER) / sharp;
    camera.updateProjectionMatrix();
    renderer.setRenderTarget(scratch);
    renderer.render(scene, camera);
    renderer.autoClear = false;
    const uniforms = (copy.material as ShaderMaterial).uniforms;
    (uniforms.uFrom as IUniform).value = scratch.texture;
    (uniforms.uShare as IUniform).value = [(cell.width * FINER) / scratch.width, (cell.height * FINER) / scratch.height];
    const left = cell.x + drawing * (cell.width + GUTTER);
    sheet.viewport.set(left, cell.y, cell.width, cell.height);
    sheet.scissor.set(left, cell.y, cell.width, cell.height);
    sheet.scissorTest = true;
    renderer.setRenderTarget(sheet);
    renderer.render(copy, camera);
    renderer.setRenderTarget(before);
    renderer.setClearColor(ground, veil);
    renderer.autoClear = autoClear;
    printed[person] = Math.max(printed[person] ?? 0, drawing + 1);
  };

  const begin = (): void => {
    const target = (width: number, height: number): WebGLRenderTarget => new WebGLRenderTarget(width, height, { depthBuffer: false, generateMipmaps: false, minFilter: LinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace });
    const wide = Math.max(...cells.map(({ x, width }) => x + (width + GUTTER) * DRAWINGS));
    const tall = Math.max(...cells.map(({ y, height }) => y + height + GUTTER));
    sheet = target(wide, tall);
    scratch = target(Math.max(...cells.map(({ width }) => width)) * FINER, Math.max(...cells.map(({ height }) => height)) * FINER);
    const [before, veil] = [renderer.getRenderTarget(), renderer.getClearAlpha()];
    renderer.getClearColor(ground);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(sheet);
    renderer.clear();
    renderer.setRenderTarget(before);
    renderer.setClearColor(ground, veil);
  };

  return {
    get texture() { return sheet?.texture ?? null; },
    get sharp() { return sharp; },
    get width() { return sheet?.width ?? 1; },
    get height() { return sheet?.height ?? 1; },
    room: (person) => rooms[person] ?? new Vector4(0, 0, 1, 1),
    cell(person, drawing) {
      const cell = cells[person];
      const done = printed[person] ?? 0;
      if (!cell || !sheet || done === 0) return null;
      return new Vector4((cell.x + (drawing < done ? drawing : 0) * (cell.width + GUTTER)) / sheet.width, cell.y / sheet.height, cell.width / sheet.width, cell.height / sheet.height);
    },
    get complete() { return printed.length > 0 && printed.every((count) => count >= DRAWINGS); },
    lay(next, size, wanted) {
      release();
      sitters = next;
      rooms = sitters.map(roomFor);
      printed = sitters.map(() => 0);
      (own.uSize as IUniform).value = size;
      const area = rooms.reduce((sum, { z, w }) => sum + z * w, 0) * DRAWINGS;
      const widest = Math.max(...rooms.map(({ z }) => z));
      sharp = Math.min(wanted, Math.sqrt(MOST_DOTS / area), (WIDEST / DRAWINGS - GUTTER - 1) / widest);
      let y = GUTTER;
      cells = rooms.map(({ z, w }) => { const [width, height] = [Math.ceil(z * sharp), Math.ceil(w * sharp)]; const cell = { x: GUTTER, y, width, height }; y += height + GUTTER; return cell; });
      for (const [i, room] of rooms.entries()) { const cell = cells[i]; if (cell) { room.z = cell.width / sharp; room.w = cell.height / sharp; } }
    },
    print(count) {
      if (!sitters.length) return;
      if (!sheet) begin();
      for (let i = 0; i < count; i++) {
        const least = Math.min(...printed);
        if (least >= DRAWINGS) break;
        /* Everybody once, then one after the other. */
        const person = least === 0 ? printed.indexOf(0) : printed.findIndex((done) => done < DRAWINGS);
        draw(person, printed[person] ?? 0);
      }
      if (printed.every((done) => done >= DRAWINGS)) { leave(); scratch?.dispose(); scratch = null; }
    },
    release,
    restore: release,
    dispose() { release(); body.dispose(); copy.geometry.dispose(); (copy.material as ShaderMaterial).dispose(); for (const { geometry } of layers) geometry.dispose(); },
  };
}
