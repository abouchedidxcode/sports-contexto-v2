import { OrthographicCamera, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer, type Texture } from "three";
import { paintFor } from "../../cast/people";
import { createHeadBook, type Head, type HeadBook } from "../../cast/heads";
import type { Assets, Bones, CreateFigureFactory, Figure, FigureFactory, FigurePicture, Look, Moves, Paint, PickView, Rig } from "../../contract";
import { createMoves } from "../../engine/makers";
import { loadLooks } from "../../looks";
import { createPaperKit } from "../../paper";

/** What of the court one cell of a sheet shows, in metres from where the figure stands. */
export interface View { left: number; right: number; bottom: number; top: number }
/** Where on the sheet, in pixels, y down. */
export interface Place { x: number; y: number; width: number; height: number }
export interface Person { pick: PickView; look: Look; bones: Bones; paint: Paint; head: Head }

/** Loads pictures the simplest way there is. Counts nothing, warns about nothing. */
function pictures(): Pick<Assets, "texture" | "json" | "release" | "progress"> & { dispose(): void } {
  const loader = new TextureLoader();
  const kept = new Map<string, Promise<Texture | null>>();
  return {
    progress: 1,
    async json<T>(path: string): Promise<T | null> { const reply = await fetch(`/collage/${path}`); return reply.ok ? ((await reply.json()) as T) : null; },
    texture(path, options = {}) {
      const known = kept.get(path);
      if (known) return known;
      const loading = loader.loadAsync(`/collage/${path}`).then((texture) => { if (options.colour !== false) texture.colorSpace = SRGBColorSpace; return texture; }, () => null);
      kept.set(path, loading);
      return loading;
    },
    release(path) { void kept.get(path)?.then((texture) => texture?.dispose()); kept.delete(path); },
    dispose() { for (const path of [...kept.keys()]) this.release(path); },
  };
}

/**
 * One and the same press for every figure maker: the paper, the dots, the light and the pinned photo heads of the game itself. The makers only
 * supply the bodies, so what differs between two sheets is theirs.
 */
export class Press {
  readonly renderer: WebGLRenderer;
  readonly moves: Moves = createMoves();
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 40);
  private readonly paper;
  private readonly assets = pictures();
  private readonly heads: HeadBook = createHeadBook(this.assets);
  readonly factory: FigureFactory;

  constructor(surface: HTMLCanvasElement, create: CreateFigureFactory) {
    this.renderer = new WebGLRenderer({ canvas: surface, antialias: true, alpha: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.autoClear = false;
    let seed = 7;
    const random = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    this.paper = createPaperKit({ renderer: this.renderer, scene: this.scene, quality: "high", calm: true, random });
    this.factory = create({ renderer: this.renderer, quality: "high", random });
    this.camera.position.z = 20;
  }

  size(width: number, height: number, background: string): void {
    this.renderer.setSize(width, height, false);
    this.renderer.setScissorTest(false);
    this.renderer.setClearColor(background, 1);
    this.renderer.clear();
  }

  async meet(pick: PickView, change: Partial<Look> = {}): Promise<Person> {
    const [looks] = await Promise.all([loadLooks(), this.heads.ready, this.factory.ready]);
    const look = { ...looks.of(pick), ...change };
    return { pick, look, bones: this.moves.bonesFor(look), paint: paintFor(pick.team, this.heads.skinOf(pick.id)), head: await this.heads.take(pick.id) };
  }

  figureOf(person: Person, detail: "hero" | "court" | "small"): Figure { return this.factory.figure(person.look, person.bones, person.paint, detail); }

  /** Prints one pose into one cell. `lift` is the jump and run-up of this step. */
  print(person: Person, figure: Figure, rig: Rig, place: Place, view: View, { head = true, news = 0, lift = [0, 0] as readonly [number, number] } = {}): FigurePicture {
    const picture = figure.print(rig);
    const scale = place.height / (view.top - view.bottom);
    const sheet = { castShadow: false, receiveShadow: false, thickness: 0, dots: Math.max(3.4 / scale, 0.012) };
    const pieces = [this.paper.piece({ ...sheet, shape: picture.shape, height: picture.height, origin: picture.origin, print: { flats: picture.flats, plate: picture.ink, news, slip: 0.1 } })];
    if (head) {
      const { neck } = picture.anchors;
      const { photo, ink, shape, height, pin, reach, tilt } = person.head;
      const face = this.paper.piece({ ...sheet, shape, height, origin: pin, print: { photo, ink, news, slip: 0 } });
      face.object.position.set((neck.at[0] - picture.origin[0]) * picture.width - Math.sin(neck.angle) * reach, (picture.origin[1] - neck.at[1]) * picture.height - Math.cos(neck.angle) * reach, 0.06);
      face.object.rotation.z = tilt - neck.angle;
      pieces.push(face);
    }
    for (const piece of pieces) { piece.object.position.x += lift[0]; piece.object.position.y += lift[1]; this.scene.add(piece.object); }
    Object.assign(this.camera, view);
    this.camera.updateProjectionMatrix();
    const { height } = this.renderer.domElement;
    this.renderer.setViewport(place.x, height - place.y - place.height, place.width, place.height);
    this.renderer.setScissor(place.x, height - place.y - place.height, place.width, place.height);
    this.renderer.setScissorTest(true);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setScissorTest(false);
    for (const piece of pieces) { this.scene.remove(piece.object); piece.dispose(); }
    return picture;
  }

  dispose(): void {
    this.factory.dispose();
    this.heads.dispose();
    this.assets.dispose();
    this.paper.dispose();
    this.renderer.dispose();
  }
}
