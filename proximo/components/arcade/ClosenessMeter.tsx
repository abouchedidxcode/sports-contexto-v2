import type { Zone } from "@/lib/shared/types";
import { METER_STEPS, closenessLabel, closenessSteps } from "@/lib/shared/closeness";

/**
 * How close a guess is, at a glance: six steps that fill from the far end toward the mystery player, in the zone's colour, with the
 * size of the group it sits inside ("Top 40"). Steps follow the engine's rank bands, so every step means the same distance.
 * `label={false}` drops the visible group text when the caller prints it elsewhere; the accessible label always stays.
 */
export function ClosenessMeter({ zone, label = true }: { zone: Zone; label?: boolean }): React.ReactElement {
  const lit = closenessSteps(zone);
  return (
    <div className="closeness" role="img" aria-label={`${closenessLabel(zone)}. ${lit} of ${METER_STEPS} steps toward the mystery player.`}>
      <span className="meter" aria-hidden="true">{Array.from({ length: METER_STEPS }, (_, i) => <i key={i} className={i < lit ? "on" : ""} />)}</span>
      {label && <span className="meter-k" aria-hidden="true">{closenessLabel(zone)}</span>}
    </div>
  );
}
