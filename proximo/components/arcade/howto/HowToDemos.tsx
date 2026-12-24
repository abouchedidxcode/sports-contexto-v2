import { SHOT_TIERS } from "@/engine/scoring";
import { Jersey } from "../Jersey";
import { GlossIcon } from "../GlossIcon";

const CLUE_JERSEY = "#1d4fb3";

/** Slide 1: a typed name and three ranked guesses. Static; the ranks are illustrative. */
export function GuessDemo(): React.ReactElement {
  return (
    <div className="ht-demo" aria-hidden="true">
      <p className="ht-input">Steph</p>
      <ol className="ht-ranks">
        <li><b className="num">#412</b><span>Kevin Garnett</span><i>Farther</i></li>
        <li><b className="num">#38</b><span>Klay Thompson</span><i>Closer</i></li>
        <li className="is-answer"><b className="num">#1</b><span>Stephen Curry</span><i>Found</i></li>
      </ol>
    </div>
  );
}

/** Slide 2: one starting clue with a bold key term and the linked player's jersey colour. */
export function ClueDemo(): React.ReactElement {
  return (
    <div className="ht-demo" aria-hidden="true">
      <p className="ht-k">Example clue</p>
      <p className="ht-clue">
        <span className="ht-jersey"><Jersey body={CLUE_JERSEY} label="2" scale={3} /></span>
        <span>Went to <b>Texas</b>, like <b className="ht-name">Kevin Durant</b></span>
      </p>
    </div>
  );
}

/** Slide 3: the trophy with the points for a find before any hint and after two, and the benchmark. */
export function ScoreDemo(): React.ReactElement {
  const swish = SHOT_TIERS[0];
  const worked = SHOT_TIERS[2];
  return (
    <div className="ht-demo ht-score" aria-hidden="true">
      <span className="ht-trophy"><GlossIcon kind="trophy" size={56} /></span>
      <ul>
        <li><span>{swish?.label}, no hints</span><b className="num">+{swish?.points}</b></li>
        <li><span>{worked?.label}, {worked?.hints} hints</span><b className="num">+{worked?.points}</b></li>
      </ul>
    </div>
  );
}
