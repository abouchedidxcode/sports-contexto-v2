import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Line, LineBasicMaterial, LineLoop, Mesh, MeshBasicMaterial, OrthographicCamera, Path, Scene, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry,
  Quaternion, Vector2, WebGLRenderer,
} from "three";
import { HEAD_HEIGHT, RIM_HEIGHT, RIM_RADIUS, MYSTERY_Z, BOARD_Z, type Bones, type CreateFigureFactory, type Figure, type FigurePicture, type Move, type MoveName, type Moves, type Rig, type Vec3 } from "@/collage/contract";
import { createFigureFactory } from "@/collage/figure";
import { BALL_RADIUS, createMoves, HEAD_RISE } from "@/collage/moves";
import { PLAYERS, type PlayerName } from "./players";

/** A window on the court, in metres. */
export interface View { left: number; right: number; bottom: number; top: number }
export interface Cell { x: number; y: number; width: number; height: number }
export interface Ask { name: MoveName; who: PlayerName; hand?: "L" | "R"; seed?: number; rim?: Vec3; head?: boolean }

const PRINT = /* glsl */ `
uniform sampler2D uFlats; uniform sampler2D uPlate; uniform float uNews; varying vec2 vAt;
void main() {
  vec4 flats = texture2D(uFlats, vAt); vec4 plate = texture2D(uPlate, vAt);
  vec3 paper = vec3(0.957, 0.914, 0.816);
  float light = dot(flats.rgb, vec3(0.3, 0.59, 0.11));
  vec3 grey = paper * mix(0.42, 1.0, light);
  vec3 tone = mix(flats.rgb, grey, uNews * flats.a) * (1.0 - plate.g * 0.62);
  vec3 seen = mix(paper, tone, plate.a);
  gl_FragColor = vec4(mix(seen, vec3(0.09, 0.07, 0.06), plate.r), 1.0);
}`;
const VERTEX = /* glsl */ `varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** Draws figures straight on, without the paper kit, so that a pose is judged as a pose. */
export class Bench {
  readonly moves: Moves = createMoves();
  readonly renderer: WebGLRenderer;
  readonly #scene = new Scene();
  readonly #camera = new OrthographicCamera(-1, 1, 1, -1, -50, 50);
  readonly #sheet: ShaderMaterial;
  readonly #cut = new Mesh<BufferGeometry, ShaderMaterial>();
  readonly #head = new Group();
  readonly #ball = new Group();
  readonly #court = new Group();
  readonly #floor: Line;
  readonly #figures = new Map<PlayerName, Figure>();
  readonly #bodies = new Map<PlayerName, Bones>();
  readonly #factory;
  rig: Rig | undefined;

  constructor(readonly canvas: HTMLCanvasElement, make: CreateFigureFactory = createFigureFactory) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setClearColor("#1b1917");
    this.renderer.autoClear = false;
    let seed = 1;
    this.#factory = make({ renderer: this.renderer, quality: "high", random: () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; } });
    this.#sheet = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: PRINT, side: DoubleSide, uniforms: { uFlats: { value: null }, uPlate: { value: null }, uNews: { value: 0 } }, depthTest: false });
    this.#cut.material = this.#sheet;
    this.#floor = this.#line([[-20, 0], [20, 0]], "#6d6250");
    this.#scene.add(this.#court, this.#floor, this.#cut, this.#head, this.#ball);
    this.#buildHead();
    this.#buildBall();
    this.#buildHoop();
  }

  #line(points: readonly (readonly [number, number])[], colour: string, loop = false): Line {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(points.flatMap(([x, y]) => [x, y, 0]), 3));
    const material = new LineBasicMaterial({ color: colour, depthTest: false });
    return loop ? new LineLoop(geometry, material) : new Line(geometry, material);
  }
  #oval(wide: number, high: number, colour: string, y = 0): Mesh {
    const shape = new Shape();
    shape.absellipse(0, y, wide, high, 0, Math.PI * 2);
    return new Mesh(new ShapeGeometry(shape, 28), new MeshBasicMaterial({ color: new Color(colour), depthTest: false }));
  }
  #buildHead(): void {
    const middle = HEAD_HEIGHT * (HEAD_RISE - 0.5);
    this.#head.add(this.#oval(HEAD_HEIGHT * 0.37, HEAD_HEIGHT * 0.49, "#f4e9d0", middle), this.#oval(HEAD_HEIGHT * 0.3, HEAD_HEIGHT * 0.42, "#cdbf9f", middle));
    const face = this.#line([[-0.09, middle + 0.05], [-0.05, middle + 0.05]], "#17120f");
    const other = this.#line([[0.05, middle + 0.05], [0.09, middle + 0.05]], "#17120f");
    const mouth = this.#line([[-0.06, middle - 0.14], [0, middle - 0.16], [0.06, middle - 0.14]], "#17120f");
    this.#head.add(face, other, mouth);
  }
  #buildBall(): void {
    const skin = new Mesh(new SphereGeometry(BALL_RADIUS, 24, 16), new MeshBasicMaterial({ color: "#e8762c", depthTest: false }));
    const ring = (turn: (angle: number) => readonly [number, number, number]): LineLoop => {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(Array.from({ length: 48 }, (_none, i) => turn((i / 48) * Math.PI * 2)).flatMap((point) => point.map((value) => value * BALL_RADIUS * 1.01)), 3));
      return new LineLoop(geometry, new LineBasicMaterial({ color: "#17120f" }));
    };
    this.#ball.add(skin, ring((a) => [Math.cos(a), Math.sin(a), 0]), ring((a) => [0, Math.cos(a), Math.sin(a)]), ring((a) => [Math.cos(a), 0, Math.sin(a)]));
  }
  #buildHoop(): void {
    const ring = Array.from({ length: 40 }, (_none, i) => { const a = (i / 40) * Math.PI * 2; return [Math.cos(a) * RIM_RADIUS, RIM_HEIGHT + Math.sin(a) * 0.05] as const; });
    const board = [[-0.91, 3.0], [0.91, 3.0], [0.91, 4.2], [-0.91, 4.2]] as const;
    const net = [[-RIM_RADIUS, RIM_HEIGHT], [-0.2, 2.45], [0.2, 2.45], [RIM_RADIUS, RIM_HEIGHT]] as const;
    this.#court.add(this.#line(board, "#7d745f", true), this.#line(net, "#7d745f"), this.#line(ring, "#f2661f", true));
    void BOARD_Z;
  }

  bodyOf(who: PlayerName): Bones {
    let bones = this.#bodies.get(who);
    if (!bones) { bones = this.moves.bonesFor(PLAYERS[who].look); this.#bodies.set(who, bones); }
    return bones;
  }

  size(width: number, height: number, ratio: number): void {
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.wipe();
  }
  wipe(): void { this.renderer.setScissorTest(false); this.renderer.clear(); }

  /** One pose in one cell of the canvas. Returns what was drawn, in court metres. */
  draw(ask: Ask, move: Move, step: number, cell: Cell, view: View, hoop: boolean, news = 0): { rig: Rig; travel: Vec3; picture: FigurePicture } {
    const { look, paint } = PLAYERS[ask.who];
    const bones = this.bodyOf(ask.who);
    let figure = this.#figures.get(ask.who);
    if (!figure) { figure = this.#factory.figure(look, bones, paint, "court"); this.#figures.set(ask.who, figure); }
    const rig = move.pose(step, bones, this.rig);
    this.rig = rig;
    const travel = move.travel(step, bones);
    const picture = figure.print(rig);
    this.#place(picture, travel);
    this.#sheet.uniforms.uNews!.value = news;
    const [rise] = [bones.head * 0];
    this.#head.visible = ask.head !== false;
    this.#head.position.set(travel[0] + rig.at.head[0], travel[1] + rig.at.head[1] + rise, 0);
    const turn = rig.turn.head;
    this.#head.rotation.z = Math.atan2(2 * (turn[3] * turn[2] + turn[0] * turn[1]), 1 - 2 * (turn[0] * turn[0] + turn[2] * turn[2]));
    this.#ball.visible = rig.ball !== null;
    if (rig.ball) {
      this.#ball.position.set(travel[0] + rig.ball.at[0], travel[1] + rig.ball.at[1], 0);
      this.#ball.quaternion.copy(new Quaternion(...rig.ball.turn));
      this.#ball.renderOrder = rig.ball.at[2] < -0.3 ? -1 : 2;
      this.#ball.children.forEach((child) => { child.renderOrder = (rig.ball?.at[2] ?? 0) < -0.3 ? -1 : 5; });
    }
    this.#cut.renderOrder = 1;
    this.#head.children.forEach((child, i) => { child.renderOrder = 2 + i * 0.1; });
    this.#court.visible = hoop;
    this.#court.children.forEach((child) => { child.renderOrder = 0; });
    const rim = ask.rim;
    this.#court.position.set(rim ? rim[0] : 0, rim ? rim[1] - RIM_HEIGHT : 0, 0);
    Object.assign(this.#camera, view);
    this.#camera.updateProjectionMatrix();
    const size = this.renderer.getSize(new Vector2());
    this.renderer.setScissorTest(true);
    this.renderer.setViewport(cell.x, size.y - cell.y - cell.height, cell.width, cell.height);
    this.renderer.setScissor(cell.x, size.y - cell.y - cell.height, cell.width, cell.height);
    this.renderer.render(this.#scene, this.#camera);
    return { rig, travel, picture };
  }

  #place(picture: FigurePicture, travel: Vec3): void {
    const { shape, width, height, origin } = picture;
    const outline = new Shape(shape.outline.map(([x, y]) => new Vector2(x, 1 - y)));
    for (const hole of shape.holes ?? []) outline.holes.push(new Path(hole.map(([x, y]) => new Vector2(x, 1 - y))));
    this.#cut.geometry.dispose();
    this.#cut.geometry = new ShapeGeometry(outline);
    this.#cut.scale.set(width, height, 1);
    this.#cut.position.set(travel[0] - origin[0] * width, travel[1] - (1 - origin[1]) * height, 0);
    this.#sheet.uniforms.uFlats!.value = picture.flats;
    this.#sheet.uniforms.uPlate!.value = picture.ink;
  }

  dispose(): void {
    for (const figure of this.#figures.values()) figure.dispose();
    this.#factory.dispose();
    this.renderer.dispose();
  }
}
export const HOME_RIM: Vec3 = [0, RIM_HEIGHT, -MYSTERY_Z];
