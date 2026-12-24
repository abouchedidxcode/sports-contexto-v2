import type { Bones, FigureFactory, FigureTools, Look, Paint } from "../contract";
import type { Balls } from "./ball/ball";
import { Bench, PrintedFigure, type Detail, type Size } from "./figure";
import { Printer } from "./print/printer";

/** Pixels of the finished picture and how much finer the plates are, by strength of the machine. */
export const SIZES: Record<FigureTools["quality"], Record<Detail, Size>> = {
  high: { hero: [1024, 1280, 1.5], court: [512, 640, 1.75], small: [224, 280, 2] },
  mid: { hero: [832, 1040, 1.5], court: [448, 560, 1.75], small: [224, 280, 1.75] },
  low: { hero: [640, 800, 1.5], court: [384, 480, 1.5], small: [192, 240, 1.5] },
};
/** Fineness of the mesh. A figure on the court is about 130 points tall, nobody sees more there. */
export const MESH: Record<Detail, number> = { hero: 1.3, court: 0.9, small: 0.5 };

/** `balls`: which held ball is printed with the hands around it. Usually only those that never meet the paper ball of the cast. */
export interface Ways { balls?: Balls }
interface Shop { printer: Printer; bench: Bench }

export class Workshop implements FigureFactory {
  readonly ready: Promise<void>;
  private readonly shops = new Map<Detail, Shop>();
  private readonly figures = new Set<PrintedFigure>();
  private closed = false;

  constructor(private readonly tools: FigureTools, private readonly ways: Ways = {}) {
    /* The programs are the only slow part. They are built while the page still unfolds, on another thread where the browser can. */
    this.ready = Promise.all((["court", "hero"] as const).map((detail) => this.shop(detail).printer.warm())).then(() => undefined);
  }

  private shop(detail: Detail): Shop {
    let shop = this.shops.get(detail);
    if (!shop) {
      const printer = new Printer(this.tools.renderer, MESH[detail]);
      shop = { printer, bench: new Bench(printer) };
      this.shops.set(detail, shop);
    }
    return shop;
  }

  figure(look: Look, bones: Bones, paint: Paint, detail: Detail = "court"): PrintedFigure {
    const { printer, bench } = this.shop(detail);
    const figure = new PrintedFigure(printer, bench, look, bones, paint, SIZES[this.tools.quality][detail], this.ways.balls ?? "behind", (gone) => this.figures.delete(gone));
    this.figures.add(figure);
    return figure;
  }

  /** Everything on the graphics card is written again from memory on its next use. Only the finished pictures have to be printed again. */
  restore(): void { if (!this.closed) for (const figure of this.figures) figure.again(); }

  /** Memory on the graphics card that all figures share: plates, lists of muscles and rings. */
  get sharedBytes(): number { return [...this.shops.values()].reduce((sum, { printer }) => sum + printer.bytes, 0); }

  dispose(): void {
    if (this.closed) return;
    this.closed = true;
    for (const figure of [...this.figures]) figure.dispose();
    for (const { printer, bench } of this.shops.values()) { bench.dispose(); printer.dispose(); }
    this.shops.clear();
  }
}

export const createFigureFactory = (tools: FigureTools, ways?: Ways): Workshop => new Workshop(tools, ways);
