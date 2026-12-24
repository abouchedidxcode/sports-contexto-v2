import type { Gear, MoveName } from "../contract/figure";

/**
 * The example set: the only players of the first version, each dressed by hand.
 *
 * The photo came first. The season is one in which the player looked like the photo, and the shirt is the one worn that season, in the site's own
 * team colours. Rows are in alphabetical order and say nothing about who is an answer: this file is sent to the browser.
 */
export interface Costume {
  readonly id: string;
  /** Letters on the chest: the site's code for the team of that season. SEA and BUF are the site's own codes for teams that moved. */
  readonly team: string;
  /** First year of the season shown. Sets the cut of the uniform. */
  readonly season: number;
  readonly jersey: string;
  readonly trim: string;
  readonly piping: string;
  readonly gear: readonly Gear[];
  /** How this player stands about after a guess. */
  readonly stance: MoveName;
  /** How this player scores after a solve. */
  readonly finish: MoveName;
  /** What follows the points. */
  readonly after: MoveName;
}

const WHITE = "#f7f3ea";
const BLACK = "#161616";
const NONE: readonly Gear[] = [];

type Row = readonly [id: string, team: string, season: number, jersey: string, trim: string, piping: string, stance: MoveName, finish: MoveName, after: MoveName, gear?: readonly Gear[]];

const ROWS: readonly Row[] = [
  ["allen-iverson", "PHI", 2003, BLACK, "#e03a3e", "#1d5fbf", "crossover", "killerCross", "ear", ["armSleeve"]],
  ["alonzo-mourning", "MIA", 2005, BLACK, "#c8102e", "#ffb81c", "hero", "block", "flex"],
  ["andre-iguodala", "GSW", 2015, WHITE, "#1d4fb3", "#ffc72c", "behind", "reverse", "team"],
  ["bob-mcadoo", "BUF", 1974, "#227ac6", "#ff933b", "#ffffff", "hips", "highJumper", "fist", ["longSocks"]],
  ["chris-paul", "LAC", 2014, "#c8102e", "#ffffff", "#1d4fb3", "callIt", "pullUp", "temple"],
  ["dennis-rodman", "CHI", 1996, BLACK, "#d0202e", "#ffffff", "onHead", "rebound", "fist"],
  ["devin-booker", "PHX", 2022, "#5b2d90", "#e56020", "#ffffff", "ballHip", "jumper", "wave"],
  ["dikembe-mutombo", "HOU", 2007, WHITE, "#ce1141", "#111111", "crossed", "swat", "wag"],
  ["dirk-nowitzki", "DAL", 2010, "#1f5fbf", "#ffffff", "#9aa0a6", "stand", "oneLeg", "fist"],
  ["dwight-howard", "PHI", 2020, "#1d5fbf", "#e03a3e", "#ffffff", "bounce", "slam", "flex"],
  ["dwyane-wade", "MIA", 2017, "#c8102e", "#111111", "#ffb81c", "oneHip", "euroStep", "myHouse", ["armSleeve"]],
  ["gary-payton", "SEA", 1998, "#0b7a4b", "#ffc72c", "#ffffff", "stance", "steal", "yap"],
  ["giannis-antetokounmpo", "MIL", 2021, "#2f7d3a", "#eee1c6", "#ffffff", "knees", "euroStep", "flex"],
  ["james-harden", "HOU", 2018, "#ce1141", "#ffffff", "#111111", "think", "stepBack", "shrug", ["armSleeve"]],
  ["kareem-abdul-jabbar", "LAL", 1986, "#ffc72c", "#6f3fb5", "#ffffff", "palmBall", "hook", "fist"],
  ["kevin-durant", "PHX", 2023, "#e56020", "#5b2d90", "#ffffff", "slouch", "reach", "brush"],
  ["klay-thompson", "GSW", 2021, "#ffc72c", "#1d4fb3", "#ffffff", "onHead", "jumper", "armsUp"],
  ["kobe-bryant", "LAL", 2013, BLACK, "#ffc72c", "#6f3fb5", "threat", "fadeaway", "fist"],
  ["kyrie-irving", "DAL", 2023, "#1f5fbf", "#ffffff", "#9aa0a6", "dribble", "fingerRoll", "blow"],
  ["larry-bird", "BOS", 1986, "#1f9d55", "#ffffff", "#ffd21f", "wipe", "setShot", "clap"],
  ["lebron-james", "LAL", 2024, "#ffc72c", "#6f3fb5", "#ffffff", "sleeve", "tomahawk", "silencer", ["armSleeve"]],
  ["luka-doncic", "DAL", 2022, WHITE, "#1f5fbf", "#9aa0a6", "whoMe", "stepBack", "armsUp"],
  ["magic-johnson", "LAL", 1986, "#6f3fb5", "#ffc72c", "#ffffff", "spin", "babyHook", "armsUp"],
  ["michael-jordan", "CHI", 1996, "#d0202e", "#111111", "#ffffff", "tug", "doubleClutch", "fist", ["wristbands"]],
  ["nikola-jokic", "DEN", 2023, "#1a5fb4", "#ffc72c", "#e03a3e", "holdLow", "oneLeg", "clap"],
  ["russell-westbrook", "LAC", 2023, "#1d4fb3", "#c8102e", "#ffffff", "bounce", "oneHander", "flex"],
  ["scottie-pippen", "CHI", 1996, WHITE, "#d0202e", "#111111", "crossed", "reach", "fist"],
  ["shai-gilgeous-alexander", "OKC", 2024, "#1d9bd6", "#ef3b24", "#ffc72c", "oneHip", "pullUp", "brush"],
  ["shaquille-o-neal", "LAL", 2003, "#6f3fb5", "#ffc72c", "#ffffff", "hero", "slam", "roof"],
  ["shawn-kemp", "SEA", 1996, WHITE, "#0b7a4b", "#ffc72c", "bounce", "oneHander", "point"],
  ["stephen-curry", "GSW", 2021, "#1d4fb3", "#ffc72c", "#ffffff", "overShoulder", "deepThree", "shimmy"],
  ["tim-duncan", "SAS", 2013, "#2b2b2b", "#c4ced4", "#ffffff", "hug", "bank", "clap", ["kneePads"]],
  ["tracy-mcgrady", "ORL", 2002, "#1d6fc9", "#111111", "#c4ced4", "slouch", "offTheGlass", "shrug"],
  ["victor-wembanyama", "SAS", 2024, WHITE, "#2b2b2b", "#9aa0a6", "behind", "reach", "roof"],
  ["vince-carter", "MEM", 2015, "#12173f", "#5d76a9", "#ffc72c", "ballHip", "windmill", "rev"],
  ["yao-ming", "HOU", 2005, "#ce1141", "#ffffff", "#111111", "holdLow", "tiptoe", "bow"],
];

export const COSTUMES: readonly Costume[] = ROWS.map(([id, team, season, jersey, trim, piping, stance, finish, after, gear]) => ({ id, team, season, jersey, trim, piping, stance, finish, after, gear: gear ?? NONE }));

const byId = new Map(COSTUMES.map((costume) => [costume.id, costume]));
/** The hand-made costume, or null for everybody who is not in the example set yet. */
export const costumeOf = (id: string): Costume | null => byId.get(id) ?? null;
