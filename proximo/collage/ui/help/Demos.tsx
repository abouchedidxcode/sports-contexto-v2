import { SHOT_CLOCK_SECONDS, SHOT_TIERS } from "@/engine/scoring";
import { Mark } from "../marks/Mark";
import { Underline } from "../marks/Underline";
import { PaperJersey } from "../marks/PaperJersey";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { Digits } from "../round/Digits";

const SLOT: Look = { kind: "slot" };
const STRIP: Look = { kind: "scrap", tone: "news", tear: 4, sides: "ends", wear: 0, lift: 1.1 };
const FOUND: Look = { kind: "scrap", tone: "top", tear: 4, sides: "ends", wear: 0.35, lift: 1.4 };
const TAG: Look = { kind: "scrap", tone: "cream", tear: 3, wear: 0, lift: 0.7 };
const HOUSING: Look = { kind: "clock", tone: "frame", tape: [{ corner: "tl", long: 32, turn: -38 }, { corner: "br", long: 30, turn: -40 }] };
const CLIPPING: Look = { kind: "scrap", tone: "news", tear: 6, wear: 0, lift: 1.2, tape: [{ corner: "top", long: 58, turn: -2 }] };
const BIG: Look = { kind: "burst", tone: "top", points: 17, deep: 0.15 };
const LITTLE: Look = { kind: "burst", tone: "under", points: 13, deep: 0.17 };

const RANKS = [["#412", "Kevin Garnett", "Farther"], ["#38", "Klay Thompson", "Closer"], ["#1", "Stephen Curry", "Found"]] as const;

/** Slide 1: a name being typed, and three guesses that get closer. The ranks are made up. */
export function GuessDemo(): React.ReactElement {
  return (
    <div className="cg-demo is-guess" aria-hidden="true">
      <Paper look={SLOT} seed="demo slot" className="cg-demo-slot"><span>Steph</span></Paper>
      <ol>
        {RANKS.map(([rank, name, word], i) => (
          <Paper as="li" key={rank} look={i === 2 ? FOUND : STRIP} seed={rank} tilt={[-1.2, 0.9, -1.6][i]} className={`cg-demo-rank${i === 2 ? " is-found" : ""}`} style={{ "--row": i } as React.CSSProperties}>
            <Paper as="b" look={TAG} seed={`tag ${rank}`} tilt={-4} className="cg-demo-tag">{rank}</Paper>
            <span>{name}</span>
            <i>{word}</i>
          </Paper>
        ))}
      </ol>
    </div>
  );
}

/** Slide 2: the clock that hands out hints, and one clue the way it looks in a round. */
export function ClueDemo(): React.ReactElement {
  return (
    <div className="cg-demo is-clue" aria-hidden="true">
      <Paper look={HOUSING} seed="demo clock" tilt={-4} className="cg-demo-clock"><Digits value={String(SHOT_CLOCK_SECONDS)} /></Paper>
      <Paper look={CLIPPING} seed="demo clue" tilt={1.4} className="cg-demo-clue">
        <span className="cg-demo-kicker">Example clue</span>
        <span className="cg-demo-fact"><PaperJersey team="" label="2" size={46} colours={{ body: "#1d4fb3", trim: "#ffffff", trim2: "#142a57" }} /><span>Went to <b>Texas</b>, like <Underline>Kevin Durant</Underline></span></span>
      </Paper>
    </div>
  );
}

/** Slide 3: what a find is worth before any hint and after two. */
export function ScoreDemo(): React.ReactElement {
  const [best, , later] = SHOT_TIERS;
  return (
    <div className="cg-demo is-score" aria-hidden="true">
      <div><Paper look={BIG} seed="best" tilt={-7} className="cg-demo-burst is-big"><b>+{best?.points}</b></Paper><span>{best?.label}, no hints</span></div>
      <div><Paper look={LITTLE} seed="later" tilt={6} className="cg-demo-burst"><b>+{later?.points}</b></Paper><span>{later?.label}, {later?.hints} hints</span></div>
      <Mark name="trophy" size={46} className="cg-demo-cup" />
    </div>
  );
}
