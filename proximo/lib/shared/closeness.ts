import { ZONES, ZONE_RANGE, type Zone } from "./types";

/** Meter steps, from the far end up to the rim. The mystery player itself fills every step. */
export const METER_STEPS = 6;

/** Highest rank a zone covers ("16-40" gives 40); null for the open-ended far end. Read from ZONE_RANGE so the two never drift. */
export function zoneCeiling(zone: Zone): number | null {
  const range = ZONE_RANGE[zone];
  if (range.endsWith("+")) return null;
  const last = range.split("-").pop();
  return Number(last);
}

/**
 * What a rank means without naming how many players there are: the size of the group of closest players it sits inside.
 * #25 reads "Top 40"; #1,809 reads "Outside the top 400".
 */
export function closenessLabel(zone: Zone): string {
  if (zone === "target") return "The mystery player";
  const ceiling = zoneCeiling(zone);
  if (ceiling !== null) return `Top ${ceiling}`;
  const deepest = zoneCeiling(ZONES[ZONES.indexOf(zone) - 1] as Zone);
  return `Outside the top ${deepest}`;
}

/** Lit meter steps for a zone: far end 1 up to the rim 6; the mystery player fills the meter. */
export function closenessSteps(zone: Zone): number {
  if (zone === "target") return METER_STEPS;
  return METER_STEPS + 1 - ZONES.indexOf(zone);
}
