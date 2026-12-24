import type { Zone } from "@/lib/shared/types";
import { GlossIcon } from "./GlossIcon";

/** Small icon that backs up the zone colour: trophy for the answer, flame for the rim, star for the paint. */
export function ZoneIcon({ zone }: { zone: Zone }): React.ReactElement | null {
  if (zone === "target") return <GlossIcon kind="trophy" size={14} />;
  if (zone === "rim") return <GlossIcon kind="flame" size={14} />;
  if (zone === "paint") return <GlossIcon kind="star" size={14} />;
  return null;
}
