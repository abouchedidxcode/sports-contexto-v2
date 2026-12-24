import type { CreateCast } from "../contract";
import { Troupe } from "./company";

export type { Company } from "./company";
export type { Telling } from "./reveal/star";
export type { CastBeat, CastMoment } from "./moments";

export const createCast: CreateCast = (stage, world) => new Troupe(stage, world);
