/**
 * Where bodies and movement come from. The owner picks the drawing style from a sheet of the same seven players (docs/DECISIONS.md); until then
 * figure B is on the stage. This file is the only place that changes with the choice.
 */
export { createFigureFactory as createFigures } from "../figure-b";
export { createMoves } from "../moves";
