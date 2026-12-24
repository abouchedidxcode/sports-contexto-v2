import type { CreateFigureFactory, Moves } from "../contract";
import { blankFigures, blankMoves } from "./blank";

/**
 * Where bodies and movement come from. Until `collage/figure` and `collage/moves` exist the plain ones stand in. This file is the only place that
 * changes when they arrive.
 */
export const createFigures: CreateFigureFactory = () => blankFigures();
export const createMoves = (): Moves => blankMoves();
