import { fold } from "./text";

const MASCOTS = [
  "wildcats", "blue devils", "tar heels", "orange", "jayhawks", "bruins", "spartans", "wolverines", "hoosiers", "cardinals",
  "huskies", "bulldogs", "tigers", "gators", "seminoles", "hurricanes", "cavaliers", "hokies", "demon deacons", "crimson tide",
  "razorbacks", "volunteers", "gamecocks", "rebels", "aggies", "longhorns", "sooners", "cowboys", "buckeyes", "badgers",
  "fighting illini", "boilermakers", "hawkeyes", "golden gophers", "cornhuskers", "red raiders", "horned frogs", "mustangs",
  "trojans", "ducks", "beavers", "cougars", "utes", "sun devils", "lobos", "rams", "aztecs", "zags", "bearcats", "musketeers",
  "red storm", "friars", "hoyas", "wildcats", "terrapins", "yellow jackets", "wolfpack", "panthers", "owls", "eagles",
  "golden bears", "cardinal", "fighting irish", "mountaineers", "knights", "bears", "bobcats", "flyers", "gaels", "pirates",
];

const ALIASES: Record<string, string> = {
  "southern california": "USC",
  usc: "USC",
  connecticut: "UConn",
  uconn: "UConn",
  "university of kentucky": "Kentucky",
  "north carolina": "North Carolina",
  unc: "North Carolina",
  "nc state": "NC State",
  "north carolina state": "NC State",
  "louisiana state": "LSU",
  lsu: "LSU",
  "ucla": "UCLA",
  "university of california los angeles": "UCLA",
  "uc berkeley": "California",
  "cal": "California",
  "mississippi": "Ole Miss",
  "nevada las vegas": "UNLV",
  unlv: "UNLV",
  "texas christian": "TCU",
  "brigham young": "BYU",
  "virginia commonwealth": "VCU",
  "st johns": "St. John's",
  "miami fl": "Miami (FL)",
  "miami florida": "Miami (FL)",
  "ohio state": "Ohio State",
};

/** Truncated or duplicated legacy spellings, folded form to the one display name. Applied after mascot stripping. */
const CANONICAL: Record<string, string> = {
  vcu: "VCU", byu: "BYU", tcu: "TCU", smu: "SMU", depaul: "DePaul", unlv: "UNLV", "unlv runnin": "UNLV",
  "texas a m": "Texas A&M", "marquette golden": "Marquette", "colorado buffaloes": "Colorado", "creighton bluejays": "Creighton",
  "pepperdine waves": "Pepperdine", "western kentucky hilltoppers": "Western Kentucky", "vanderbilt commodores": "Vanderbilt",
  "iowa state cyclones": "Iowa State", "nevada wolf pack": "Nevada", "providence college": "Providence", "wisconsin madison": "Wisconsin",
  "la salle explorers": "La Salle", "long beach state 49ers": "Long Beach State", "marshall thundering herd": "Marshall",
  "penn state nittany lions": "Penn State", "tulane green wave": "Tulane", "umass minutemen": "UMass", massachusetts: "UMass",
  "saint joseph s": "Saint Joseph's", "saint joseph s hawks": "Saint Joseph's", "saint mary s college": "Saint Mary's",
  "st mary s": "Saint Mary's", "saint mary s": "Saint Mary's", "st john s": "St. John's", "california los angeles ucla": "UCLA",
  "louisiana state lsu": "LSU", "illinois urbana champaign": "Illinois", "california santa barbara": "UC Santa Barbara",
  "virginia commonwealth": "VCU",
};
/** Placeholders and truncations that name no school. */
const DROP = new Set(["st", "college name", "cholet"]);

const CLUB = /(g league|ignite|overtime elite|mega|real madrid|barcelona|maccabi|breakers|metropolitans|\bais\b|illawarra|olympiacos|panathinaikos|fenerbahce|efes|cska|baskonia|valencia|partizan|zvezda|crvena|cibona|zadar|zalgiris|bayern|alba berlin|ratiopharm|strasbourg|asvel|limoges|nanterre|pro a|nbl|\bfc\b|\bbc\b|\bkk\b|basket|olimpia|virtus|benetton|joventut|unicaja|gran canaria|tau ceramica|lietuvos|rytas|khimki|unics|\bbk\b)/;
const NOT_A_COLLEGE = new Set(["none", "unknown", "none high school", "high school", "n a", "na", ""]);

function titleCase(s: string): string {
  return s.replace(/\b([a-z])([a-z]*)/g, (_m, a: string, b: string) => a.toUpperCase() + b);
}

/** Normalize a messy legacy college string. Returns null for non-colleges (HS, unknown, pro clubs are filtered later by frequency). */
export function normalizeCollege(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let f = fold(raw).replace(/^university of /, "").replace(/\buniversity\b/g, "").replace(/\s+/g, " ").trim();
  if (CLUB.test(f) || NOT_A_COLLEGE.has(f) || /\bhigh school\b|\bhs\b|\bacademy\b|\bprep\b/.test(f)) return null;
  for (const mascot of MASCOTS) {
    if (f.endsWith(` ${mascot}`) && f.length > mascot.length + 2) {
      f = f.slice(0, -mascot.length - 1).trim();
      break;
    }
  }
  if (DROP.has(f)) return null;
  const alias = ALIASES[f] ?? CANONICAL[f];
  if (alias) return alias;
  return titleCase(f);
}
