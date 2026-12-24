"use client";
import Link from "next/link";
import { SourceCredit } from "@/components/seo/SourceCredit";
import { TEST_ID, type TestId } from "../../contract";
import { Mark } from "../marks/Mark";
import type { MarkName } from "../marks/shapes";
import { Paper } from "../paper/Paper";
import type { Look } from "../paper/looks";
import { Press } from "../parts/Press";
import { useTools } from "../parts/tools";
import { CloseButton } from "./CloseButton";
import { Sheet } from "./Sheet";

const STRIPS: readonly Look[] = [{ kind: "scrap", tone: "top", tear: 6, sides: "ends", wear: 0.4, lift: 1.4 }, { kind: "scrap", tone: "cream", tear: 6, sides: "ends", wear: 0, lift: 1.4 }, { kind: "scrap", tone: "news", tear: 6, sides: "ends", wear: 0, lift: 1.4 }];
const TILT = [-1.6, 1.1, -0.7] as const;
const SMALL_PRINT: Look = { kind: "scrap", tone: "news", tear: 5, wear: 0 };
/** The pages of the site this game belongs to. */
const PLACES = [["/how-to-play", "How to play"], ["/hoops/players", "Players"], ["/games-like-poeltl", "Games like Poeltl"], ["/legal", "Legal"]] as const;

interface Entry { label: string; mark: MarkName; run: () => void; testId?: TestId }

/** Tear-off strips: one thing on each, nothing else. */
export function Menu({ open, onTitle, onClose }: { open: boolean; onTitle: boolean; onClose: () => void }): React.ReactElement {
  const { actions } = useTools();
  const entries: Entry[] = [
    { label: "How to", mark: "question", run: actions.openHelp },
    { label: "Stats", mark: "bars", run: actions.openStats, testId: TEST_ID.stats },
    ...(onTitle ? [] : [{ label: "Title screen", mark: "page" as const, run: actions.home, testId: TEST_ID.home }]),
  ];
  return (
    <Sheet open={open} label="Game menu" onClose={onClose} from="right" className="cg-menu">
      <div className="cg-menu-page">
        <CloseButton of="Game menu" onPress={onClose} />
        <ul className="cg-menu-strips">
          {entries.map(({ label, mark, run, testId }, i) => (
            <li key={label} className="cg-menu-item" style={{ "--row": i } as React.CSSProperties}>
              <Press look={STRIPS[i % STRIPS.length] as Look} seed={label} tilt={TILT[i % TILT.length]} cue="paper.rustle" className={`cg-menu-strip${i === 0 ? " is-loud" : ""}`} testId={testId} onPress={() => { onClose(); run(); }}><Mark name={mark} size={27} />{label}</Press>
            </li>
          ))}
        </ul>
        {onTitle && (
          <Paper look={SMALL_PRINT} seed="small print" tilt={0.6} className="cg-small-print">
            <p>Independent fan game. Not affiliated with or endorsed by the NBA, any team or any player. No accounts, no ads; your streak and stats stay on this device. <SourceCredit /></p>
            <nav aria-label="Site pages">{PLACES.map(([path, name]) => <Link key={path} href={path} prefetch={false}>{name}</Link>)}</nav>
          </Paper>
        )}
      </div>
    </Sheet>
  );
}
