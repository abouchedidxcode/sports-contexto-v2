/**
 * Similarity weights, version v3. The single source of truth: the evaluation suite and the docs
 * (docs/rebuild/SIMILARITY_ENGINE.md) describe exactly these numbers. Change a weight -> bump `version`.
 */
export const WEIGHTS = {
  version: "v3.1",
  teammate: { perSqrtSeason: 17, seasonCap: 9, gamesRamp: 120, minGameFactor: 0.4, coreBonus: 8, coreStature: 50 },
  franchise: { perSqrtSeason: 3.2, perFranchiseCap: 9, totalCap: 12 },
  era: { max: 14, sigmaYears: 9, overlapPerYear: 0.6, overlapCap: 4, primeWindow: 14 },
  debutClass: { same: 10, plusMinusOne: 5, plusMinusTwo: 2 },
  college: { same: 8 },
  country: { sameNonUsa: 14 },
  position: { sameGroup: 5, adjacentGroup: 1.5, sharedPrecise: 3 },
  stature: { simMax: 5, simExponent: 2, fameMax: 13, fameExponent: 0.8 },
  salience: { floor: 0.45, fullAtStature: 30 },
  /** Fame and shared accolades fade across eras: weight = floor + (1-floor) * exp(-(gapYears/sigma)^2) */
  eraFade: { sigmaYears: 20, floor: 0.35 },
  accolades: { mvp: 6, dpoy: 4, fmvp: 3, multiChamp: 4, hof: 2, cap: 14 },
  /** Skill identity that does not fade across eras: two defensive anchors are twins whatever the decade. */
  roleTwin: { bothDpoy: 8 },
  family: { father_son: 52, brothers: 46, other: 30 },
  tags: { perShared: 4, cap: 8, shareable: ["defender", "shooter", "dunker", "6moy", "cultfav", "clutch", "rolep"] },
  coTeammates: { minStature: 30, scale: 1.8, exponent: 0.7, cap: 10 },
  tail: { statureEpsilon: 0.02 },
} as const;
