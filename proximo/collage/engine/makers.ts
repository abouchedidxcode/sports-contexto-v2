import type { CreateFigureFactory } from "../contract";
import { blankFigures } from "./blank";

/**
 * Where bodies and movement come from. Until `collage/figure` has a winner the plain cards stand in. This file is the only place that changes when
 * it arrives.
 */
export const createFigures: CreateFigureFactory = () => blankFigures();
export { createMoves } from "../moves";
