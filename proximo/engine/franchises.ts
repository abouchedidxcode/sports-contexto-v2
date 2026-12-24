export const FRANCHISE_NAMES: Record<string, string> = {
  ATL: "Hawks", BOS: "Celtics", BKN: "Nets", CHA: "Hornets", CHI: "Bulls", CLE: "Cavaliers", DAL: "Mavericks",
  DEN: "Nuggets", DET: "Pistons", GSW: "Warriors", HOU: "Rockets", IND: "Pacers", LAC: "Clippers", LAL: "Lakers",
  MEM: "Grizzlies", MIA: "Heat", MIL: "Bucks", MIN: "Timberwolves", NOP: "Pelicans", NYK: "Knicks", OKC: "Thunder",
  ORL: "Magic", PHI: "76ers", PHX: "Suns", POR: "Trail Blazers", SAC: "Kings", SAS: "Spurs", TOR: "Raptors",
  UTA: "Jazz", WAS: "Wizards",
  "ABA-KEN": "Kentucky Colonels", "ABA-SSL": "Spirits of St. Louis", "ABA-UTA": "Utah Stars", "ABA-VIR": "Virginia Squires",
  "ABA-OAK": "Oakland Oaks", "ABA-WSC": "Washington Caps", "ABA-PIT": "Pittsburgh Pipers",
};
export const franchiseName = (id: string): string => FRANCHISE_NAMES[id] ?? id;

/** Name the team carried in a given season (SuperSonics, Bullets, Braves...). Lineage ids stay modern; display follows the era. */
export function teamNameAt(id: string, season: number): string {
  switch (id) {
    case "OKC": return season < 2008 ? "SuperSonics" : "Thunder";
    case "WAS": return season < 1997 ? "Bullets" : "Wizards";
    case "NOP": return season < 2013 ? "Hornets" : "Pelicans";
    case "CHA": return season >= 2004 && season < 2014 ? "Bobcats" : "Hornets";
    case "LAC": return season < 1978 ? "Braves" : "Clippers";
    case "SAC": return season < 1972 ? "Royals" : "Kings";
    case "PHI": return season < 1963 ? "Nationals" : "76ers";
    case "MEM": return "Grizzlies";
    default: return franchiseName(id);
  }
}

/**
 * Every name a franchise carried across the given seasons, in order, joined with "/" ("SuperSonics/Thunder"). A player whose time with
 * one franchise spans a rename (Kevin Durant, Anthony Davis, Kemba Walker) shows both names instead of only the first.
 */
export function teamNamesAcross(id: string, seasons: readonly number[]): string {
  const names: string[] = [];
  for (const season of [...seasons].sort((a, b) => a - b)) {
    const name = teamNameAt(id, season);
    if (!names.includes(name)) names.push(name);
  }
  return names.length > 0 ? names.join("/") : franchiseName(id);
}
