import { franchiseJersey } from "@/components/arcade/jerseyTrim";
import { statureFor, type Bones, type Look, type Paint, type PickView, type StageContext } from "../contract";
import { cutFor, loadLooks, type Looks } from "../looks";
import { costumeOf, type Costume } from "../set";
import { girthOf } from "../moves";
import { createHeadBook, type Head, type HeadBook } from "./heads";
import { TUNING } from "./tuning";

/** Everything known about a player who may be shown: how tall, how heavy, which colours, which head. */
export interface Person {
  id: string;
  look: Look;
  bones: Bones;
  paint: Paint;
  /** Height on the court, head included. */
  tall: number;
  /** Dressed by hand: how this player stands, scores and celebrates. Null for everybody outside the example set. */
  costume: Costume | null;
}

export interface Casting {
  /** Facts and the list of photos are here. The game never waits for it, people just look more ordinary until then. */
  readonly ready: Promise<void>;
  readonly heads: HeadBook;
  /** Works at any time. `leaning` on facts that have not arrived yet gives an average body for the position. */
  meet(pick: PickView): Person;
  dispose(): void;
}

const code = (team: string): string | null => (/^[A-Z]{3}$/.test(team) ? team : null);

/** The shirt picked by hand, or the franchise's own colours. */
export function paintFor(team: string, skin: string | null, costume: Costume | null = null): Paint {
  if (costume) return { skin, jersey: costume.jersey, trim: costume.trim, piping: costume.piping, code: costume.team };
  const { body, trim, trim2 } = franchiseJersey(team);
  return { skin, jersey: body, trim, piping: trim2, code: code(team) };
}

export function createCasting(stage: StageContext): Casting {
  const heads = createHeadBook(stage.assets);
  let looks: Looks | null = null;
  const typical: Look = { id: "", height: 200, weight: 99, source: "typical", hand: "R", cut: "slim", style: "slasher", gear: [] };
  const ready = Promise.all([loadLooks().then((found) => { looks = found; }), heads.ready])
    .then(() => undefined, (error: unknown) => { stage.report(error, "facts about players"); });
  return {
    ready, heads,
    meet(pick) {
      const costume = costumeOf(pick.id);
      const facts = looks ? looks.of(pick) : { ...typical, id: pick.id };
      const look = costume ? { ...facts, cut: cutFor(costume.season), gear: costume.gear } : facts;
      const bones = stage.moves.bonesFor(look);
      /* The drawn neck is as wide as the one in the photo, so nobody can see where the photo ends. */
      const neck = heads.neckOf(pick.id);
      if (neck) girthOf(bones).neck = (neck / 2) * TUNING.neckWide;
      return { id: pick.id, look, bones, paint: paintFor(pick.team, heads.skinOf(pick.id), costume), tall: statureFor(look.height), costume };
    },
    dispose: () => heads.dispose(),
  };
}

export type { Head };
