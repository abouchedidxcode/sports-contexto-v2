import type { CreateCast } from "../contract";
import { Troupe } from "./company";

export type { Company, HeroPlace } from "./company";
export type { CastBeat, CastMoment } from "./moments";

export const createCast: CreateCast = (stage, world) => new Troupe(stage, world);
