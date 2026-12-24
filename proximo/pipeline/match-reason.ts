import type { Reason } from "../engine/explain";

const ROLE_PLURAL: Record<string, string> = {
  defender: "defenders", shooter: "shooters", "high-flyer": "high-flyers", "sixth man": "sixth men", "fan favorite": "fan favorites",
  clutch: "clutch players", "role player": "role players",
};

function phrase(reason: Reason, sharedTeams: string | null): string {
  const text = reason.text;
  switch (reason.kind) {
    case "teammate": return sharedTeams ? `${sharedTeams} teammates` : "former teammates";
    case "debutClass": {
      const year = /\((\d{4})\)/.exec(text)?.[1];
      return year ? `same ${year} rookie class` : "came into the league a year or two apart";
    }
    case "style": return `both ${text.replace(/^Similar role: /, "").split(", ").map((role) => ROLE_PLURAL[role] ?? `${role} players`).join(" and ")}`;
    default: return text.charAt(0).toLowerCase() + text.slice(1);
  }
}

/** Turns the engine's reason labels into one line a fan would say: "Timberwolves teammates, same 2014 rookie class". */
export function matchReason(reasons: readonly Reason[], sharedTeams: string | null): string {
  const teammatesFirst = [...reasons].sort((a, b) => Number(b.kind === "teammate") - Number(a.kind === "teammate"));
  const line = teammatesFirst.map((reason) => phrase(reason, sharedTeams)).join(", ");
  return line.charAt(0).toUpperCase() + line.slice(1);
}
