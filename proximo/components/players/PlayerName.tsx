import Link from "next/link";
import { pathForId } from "@/lib/seo/playerPages";

/** A player's name, linked when that player has a page too. */
export function PlayerName({ id, name }: { id: string; name: string }): React.ReactElement {
  const path = pathForId(id);
  return path ? <Link href={path}>{name}</Link> : <>{name}</>;
}
