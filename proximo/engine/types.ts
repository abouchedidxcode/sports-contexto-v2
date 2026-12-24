export type PosGroup = "G" | "F" | "C";
export type Tier = 0 | 1 | 2 | 3;

export interface Honors {
  champs: number;
  mvp: number;
  fmvp: number;
  dpoy: number;
  allStar: number;
  hof: boolean;
  /** false when no editorial/sourced honors exist for this player (zeros are placeholders) */
  known: boolean;
}

export interface Player {
  id: string;
  name: string;
  aliases: string[];
  nbaId: string | null;
  legacyIds: string[];
  group: PosGroup;
  /** precise positions (PG/SG/SF/PF/C); empty when only the G/F/C group is known */
  positions: string[];
  college: string | null;
  country: string | null;
  debut: number;
  last: number;
  active: boolean;
  /** true when the debut is clipped by the 1970 start of the roster ledger (real debut may be earlier) */
  lc?: boolean;
  /** current team (franchise id) confirmed on Basketball-Reference when it differs from the ledger's last team (see pipeline/editorial/verified-current-teams.tsv) */
  ct?: string;
  /** Basketball-Reference listed height (inches) and weight (pounds, null if unknown). Display and hint data only; never a similarity feature. */
  body?: { h: number; w: number | null };
  /** Draft year/round/pick (round "U" = undrafted). Hint data only. */
  draft?: { y: number | null; r: number | "U"; p: number | null };
  /** Career regular-season per-game averages and games played. Hint data only. */
  avg?: { pts: number; reb: number; ast: number; g: number };
  /** [season start year, franchise id] sorted by season */
  stints: [number, string][];
  honors: Honors;
  tier: Tier;
  guessable: boolean;
  tags: string[];
  /** 0-100 log-scaled Wikipedia pageviews (2024), null when unmeasured */
  pop: number | null;
  /** 0-100 composite of honors, used as a similarity feature and answer gate. Not a popularity measure. */
  stature: number;
}

/** [aIndex, bIndex, seasonsTogether, gamesTogether (-1 = unknown), lastSeasonTogether] */
export type TeammateRow = [number, number, number, number, number];
/** [aIndex, bIndex, relation] */
export type FamilyRow = [number, number, string];

export interface Pack {
  version: string;
  builtFrom: string;
  asOfSeason: number;
  players: Player[];
  teammates: TeammateRow[];
  family: FamilyRow[];
}
