export type Corroboration = "yes" | "no" | "n-a";
export type Risk = "high" | "med" | "low";

export interface Claim {
  player: string;
  playerId: string;
  field: string;
  claimed: string;
  shown: string;
  corroborated: Corroboration;
  /** computed evidence behind the corroboration column, plus cross-checks that are not the ledger */
  evidence: string;
  /** what a human should look up for this row */
  checklist: string;
  /** 0-150ish composite used to sort and to derive the risk label */
  score: number;
  /** player played in the last two seasons of data: confirm before treating any discrepancy as a bug */
  recent: boolean;
}

export const riskLabel = (score: number): Risk => (score >= 105 ? "high" : score >= 78 ? "med" : "low");
