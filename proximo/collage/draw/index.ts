/** Paper, tape, torn edges, strokes and small props, all made in code. How to use each of them: README.md in this folder. */
export * from "./seed";
export * from "./geometry";
export type { EdgeKind, TearSize } from "./edge/profile";
export { tearAlong, traceEdges } from "./edge/trace";
export type { Trace } from "./edge/trace";
export { DEFAULT_TEAR, scrap, sheet } from "./edge/sheet";
export type { PaperOutline, SheetEdges, SheetOptions, SheetSide, TearOptions } from "./edge/sheet";
export { fluffOf, linesPath } from "./edge/fibres";
export type { Fluff } from "./edge/fibres";
export { tape } from "./tape/tape";
export type { Ridge, TapeOptions, TapeStrip } from "./tape/tape";
export { drawInk } from "./stroke/ink";
export type { InkDrawing, InkOptions, Movement } from "./stroke/ink";
export type { InkFeel, Nib } from "./stroke/ribbon";
export { arrow, circled, cross, crossOut, freehand, scribble, speedLines, tick, underline, zigzag } from "./stroke/hand";
export { STOCKS, stockStyle } from "./stock/stocks";
export type { StockFile, StockName, StockStyle } from "./stock/stocks";
