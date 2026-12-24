import { Color, LinearFilter, LinearMipmapLinearFilter, OrthographicCamera, Scene, SRGBColorSpace, WebGLRenderTarget, type Object3D, type Texture, type WebGLRenderer } from "three";
import { BUST, BUST_TALL, BUST_WIDE } from "./busts";

const COLUMNS = 8;
const ROWS = 6;
const PIXELS_PER_UNIT = 168;
const CELL = { width: Math.round(BUST_WIDE * PIXELS_PER_UNIT), height: Math.round(BUST_TALL * PIXELS_PER_UNIT) };
/** Far above the arena: no shadow of the court falls on what is being photographed here. */
const BOOTH_HEIGHT = 400;

export interface Cell { readonly index: number; readonly u: number; readonly v: number; readonly wide: number; readonly tall: number }

/**
 * One big sheet of stickers. Whoever leaves the court is photographed into a cell of it, exactly as they were printed, so forty of them cost
 * one texture and one draw call.
 */
export class StickerSheet {
  readonly #target: WebGLRenderTarget;
  readonly #booth = new Scene();
  readonly #camera = new OrthographicCamera(-BUST.half, BUST.half, BUST.above, -BUST.below, 0.1, 10);
  readonly #free: number[] = Array.from({ length: COLUMNS * ROWS }, (_, i) => COLUMNS * ROWS - 1 - i);
  readonly #before = new Color();

  constructor(private readonly renderer: WebGLRenderer) {
    this.#target = new WebGLRenderTarget(CELL.width * COLUMNS, CELL.height * ROWS, { colorSpace: SRGBColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, samples: 4 });
    this.#target.texture.anisotropy = 4;
    this.#target.scissorTest = true;
    this.#camera.position.set(0, BOOTH_HEIGHT, 5);
    this.#booth.matrixWorldAutoUpdate = true;
  }

  get texture(): Texture { return this.#target.texture; }
  get room(): number { return this.#free.length; }

  /** Takes an empty cell. Null when the sheet is full. */
  take(): Cell | null {
    const index = this.#free.pop();
    if (index === undefined) return null;
    return { index, u: (index % COLUMNS) / COLUMNS, v: Math.floor(index / COLUMNS) / ROWS, wide: 1 / COLUMNS, tall: 1 / ROWS };
  }
  give(cell: Cell): void { this.#free.push(cell.index); }

  /** Photographs this object, chin at its origin, into the cell. The object goes back to where it was. */
  print(cell: Cell, object: Object3D): void {
    const { renderer } = this;
    const { parent, visible } = object;
    this.#booth.add(object);
    object.visible = true;
    object.position.y += BOOTH_HEIGHT;
    const target = this.#target;
    const [x, y] = [(cell.index % COLUMNS) * CELL.width, Math.floor(cell.index / COLUMNS) * CELL.height];
    target.viewport.set(x, y, CELL.width, CELL.height);
    target.scissor.set(x, y, CELL.width, CELL.height);
    const alpha = renderer.getClearAlpha();
    const kept = renderer.getRenderTarget();
    const { autoClear } = renderer;
    renderer.getClearColor(this.#before);
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = true;
    renderer.setRenderTarget(target);
    renderer.render(this.#booth, this.#camera);
    renderer.setRenderTarget(kept);
    renderer.autoClear = autoClear;
    renderer.setClearColor(this.#before, alpha);
    object.position.y -= BOOTH_HEIGHT;
    object.visible = visible;
    this.#booth.remove(object);
    parent?.add(object);
  }

  dispose(): void { this.#target.dispose(); }
}
