import { formatPoints } from "@/lib/shared/format";
import { BANDS, BENCHMARK, bandFor } from "@/engine/scoring";

const rangeOf = (i: number): string => {
  const band = BANDS[i] as { min: number };
  const above = BANDS[i - 1];
  return above ? `${formatPoints(band.min)}-${formatPoints(above.min - 1)}` : `${formatPoints(band.min)}+`;
};

/** The end-of-night bands with the player's band marked, so every score has a meaning at a glance (D45). */
export function BandLadder({ total }: { total: number }): React.ReactElement {
  const mine = bandFor(total);
  return (
    <div className="band-ladder">
      <p className="sec-label">{total >= BENCHMARK ? `Over ${formatPoints(BENCHMARK)}. That is the feat.` : `Break ${formatPoints(BENCHMARK)}.`}</p>
      <ol aria-label="Score bands">
        {BANDS.map((band, i) => (
          <li key={band.name} className={band.name === mine ? "is-mine" : undefined} aria-current={band.name === mine ? "true" : undefined}>
            <span className="num">{rangeOf(i)}</span>
            <b>{band.name}</b>
            {band.name === mine && <i className="band-you">YOU</i>}
          </li>
        ))}
      </ol>
    </div>
  );
}
