import type { Look, Paint } from "@/collage/contract/figure";
import { cutFor, loadLooks } from "@/collage/looks";
import { costumeOf, type Costume } from "@/collage/set/costumes";

export interface Model {
  look: Look;
  paint: Paint;
  costume: Costume;
}

export async function model(id: string): Promise<Model> {
  const costume = costumeOf(id);
  if (!costume) throw new Error("Choose an example player");
  const { jersey, trim, piping, team, season, gear } = costume;
  const looks = await loadLooks();
  const profile = looks.of({ id, name: id, group: "F", team });
  const look: Look = { ...profile, cut: cutFor(season), gear };
  return { look, paint: { jersey, trim, piping, code: team, skin: null }, costume };
}
