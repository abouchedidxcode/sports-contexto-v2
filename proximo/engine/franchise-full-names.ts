import { teamNameAt } from "./franchises";

const CITY: Record<string, string> = {
  ATL: "Atlanta", BOS: "Boston", CHA: "Charlotte", CHI: "Chicago", CLE: "Cleveland", DAL: "Dallas", DEN: "Denver", DET: "Detroit",
  GSW: "Golden State", HOU: "Houston", IND: "Indiana", LAL: "Los Angeles", MIA: "Miami", MIL: "Milwaukee", MIN: "Minnesota",
  NYK: "New York", ORL: "Orlando", PHI: "Philadelphia", PHX: "Phoenix", POR: "Portland", SAS: "San Antonio", TOR: "Toronto",
};

/** City the franchise played under in the season starting that year, for the ones that moved. */
function cityAt(id: string, season: number): string {
  switch (id) {
    case "BKN": return season < 2012 ? "New Jersey" : "Brooklyn";
    case "MEM": return season < 2001 ? "Vancouver" : "Memphis";
    case "OKC": return season < 2008 ? "Seattle" : "Oklahoma City";
    case "NOP": return "New Orleans";
    case "SAC": return season < 1985 ? "Kansas City" : "Sacramento";
    case "WAS": return "Washington";
    case "LAC": return season < 1978 ? "Buffalo" : season < 1984 ? "San Diego" : "Los Angeles";
    case "UTA": return season < 1979 ? "New Orleans" : "Utah";
    default: return CITY[id] ?? "";
  }
}

/** "New Jersey Nets", "Seattle SuperSonics", "Vancouver Grizzlies": the name on the jersey that season. */
export const franchiseFullNameAt = (id: string, season: number): string => `${cityAt(id, season)} ${teamNameAt(id, season)}`.trim();
