import { z } from "zod";

/** Provenance: every non-trivial field family records where it came from. */
export const Provenance = z.object({
  source: z.string(),
  kind: z.enum(["sourced", "derived", "editorial"]),
  confidence: z.number().min(0).max(1),
});
export type Provenance = z.infer<typeof Provenance>;

export const Position = z.enum(["PG", "SG", "SF", "PF", "C"]);
export type Position = z.infer<typeof Position>;

export const Honors = z.object({
  championships: z.number().int().min(0),
  allStar: z.number().int().min(0),
  allNba: z.number().int().min(0),
  mvp: z.number().int().min(0),
  finalsMvp: z.number().int().min(0),
  dpoy: z.number().int().min(0),
  hallOfFame: z.boolean(),
  /** true when the numbers came from a source, false when the field was absent upstream and zeros are placeholders */
  known: z.boolean(),
});
export type Honors = z.infer<typeof Honors>;

/** One contiguous-or-not membership of a player on a franchise in a season. */
export const Stint = z.object({
  season: z.number().int(), // start year, 2003 == 2003-04
  franchise: z.string(), // franchise lineage key, e.g. "OKC" for Sonics+Thunder
});
export type Stint = z.infer<typeof Stint>;

export const PlayerCore = z.object({
  id: z.string(),
  name: z.string(),
  aliases: z.array(z.string()),
  nbaId: z.string().nullable(),
  brId: z.string().nullable(),
  positions: z.array(Position),
  college: z.string().nullable(),
  country: z.string().nullable(),
  debut: z.number().int().nullable(), // first NBA season start year
  last: z.number().int().nullable(), // last NBA season start year (current season for actives)
  active: z.boolean(),
  stints: z.array(Stint),
  honors: Honors,
  provenance: z.record(z.string(), Provenance),
});
export type PlayerCore = z.infer<typeof PlayerCore>;

export const Tier = z.enum(["standard", "advanced", "expert", "none"]);
export type Tier = z.infer<typeof Tier>;

export const Eligibility = z.object({
  guessable: z.boolean(),
  answerTier: Tier,
  /** 0-100 composite recognizability; popularity != performance != importance != suitability */
  popularity: z.number().min(0).max(100),
  popularityConfidence: z.number().min(0).max(1),
  performance: z.number().min(0).max(100),
  historical: z.number().min(0).max(100),
  suitability: z.number().min(0).max(100),
  reasons: z.array(z.string()),
});
export type Eligibility = z.infer<typeof Eligibility>;

export const TeammateEdge = z.object({
  a: z.string(),
  b: z.string(),
  seasons: z.number().int().min(1),
  /** games together if known, else null (roster-only overlap) */
  games: z.number().int().nullable(),
  franchises: z.array(z.string()),
  last: z.number().int(),
});
export type TeammateEdge = z.infer<typeof TeammateEdge>;

export const FamilyEdge = z.object({
  a: z.string(),
  b: z.string(),
  relation: z.string(),
});
export type FamilyEdge = z.infer<typeof FamilyEdge>;
