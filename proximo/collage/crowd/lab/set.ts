import { Group, Vector3 } from "three";
import { BASELINE_Z, BOARD_Z, COURT_HALF_WIDTH, HALF_COURT_Z, MYSTERY_Z, paletteFor, RIM_HEIGHT, type Crowd, type CrowdMood, type Piece, type Shot, type StageContext, type World } from "../../contract";
import { emptyWorld } from "../../engine/still";
import { HIDDEN, seatsFor } from "../../world/stands";
import { createCrowd } from "..";
import { towardCourt } from "../seats";

/** What the lab can show, all of it also reachable by URL: ?round=4&mood=jump&power=1&heat=0&rise=1&view=play&bare=1 */
export interface Choice {
  round: number;
  mood: CrowdMood;
  power: number;
  heat: number;
  rise: number;
  view: ViewName;
}
export type ViewName = "play" | "solve" | "close" | "left" | "right" | "top";
export const VIEWS: readonly ViewName[] = ["play", "solve", "close", "left", "right", "top"];
export const MOODS: readonly CrowdMood[] = ["quiet", "murmur", "lean", "jump"];

const CLOSE: Record<Exclude<ViewName, "play">, Shot> = {
  solve: { target: [0, 2.2, 0], width: 7, height: 7, pitch: 20, yaw: 0, lens: 24 },
  close: { target: [-4.6, 1.7, -4.4], width: 4.6, height: 2.8, pitch: 14, yaw: 0, lens: 24 },
  left: { target: [-9.6, 1.8, 1], width: 7, height: 4.6, pitch: 18, yaw: 0, lens: 24 },
  right: { target: [9.6, 1.8, 1], width: 7, height: 4.6, pitch: 18, yaw: 0, lens: 24 },
  top: { target: [0, 0, 0], width: 30, height: 20, pitch: 78, yaw: 0, lens: 24 },
};

/** The playing camera as the director frames it: board on top, far guesses at the bottom, flatter on wide windows. */
export function shotOf(stage: StageContext, view: ViewName): Shot {
  if (view !== "play") return CLOSE[view];
  const wide = stage.rig.frame.width > stage.rig.frame.height;
  const corners = [new Vector3(-1.5, 4.1, BOARD_Z), new Vector3(1.5, 4.1, BOARD_Z), new Vector3(-3.4, 0, 12.4), new Vector3(3.4, 0, 12.4)];
  return stage.rig.fit(corners, { pitch: wide ? 19 : 34, yaw: 0, lens: 24 });
}

export interface CrowdSet extends World { readonly stands: Crowd; dressAs(round: number): void }

/** Plain cards where the world will put its stands, so nobody floats while I work alone. */
function standIns(stage: StageContext, round: number, night: string): Piece[] {
  return seatsFor(round).flatMap((row) => {
    const length = Math.hypot(row.to[0] - row.from[0], row.to[2] - row.from[2]);
    const toward = towardCourt(row);
    const card = stage.paper.piece({ width: length, height: HIDDEN + 0.3, castShadow: false, print: { paper: row.beat % 0.5 === 0 ? "#26231f" : night } });
    card.object.position.set((row.from[0] + row.to[0]) / 2 + toward[0] * 0.2, row.from[1] - 0.3, (row.from[2] + row.to[2]) / 2 + toward[1] * 0.2);
    card.object.rotation.y = Math.atan2(toward[0], toward[1]);
    return [card];
  });
}

/** A bare court with a board and a stand-in for the mystery player, so the crowd is judged with what it has to frame. */
export function crowdWorld(stage: StageContext, crowd: Crowd = createCrowd(stage)): CrowdSet {
  const root = new Group();
  const { paper } = stage;
  const floor = paper.piece({ width: COURT_HALF_WIDTH * 2, height: HALF_COURT_Z - BASELINE_Z, castShadow: false });
  floor.object.rotation.x = -Math.PI / 2;
  floor.object.position.set(0, 0.004, HALF_COURT_Z);
  const apron = paper.piece({ width: 34, height: HALF_COURT_Z + 3.4, castShadow: false });
  apron.object.rotation.x = -Math.PI / 2;
  apron.object.position.set(0, -0.04, HALF_COURT_Z);
  const board = paper.piece({ width: 3, height: 2 });
  board.object.position.set(0, RIM_HEIGHT - 0.3, BOARD_Z);
  const post = paper.piece({ width: 0.55, height: RIM_HEIGHT });
  post.object.position.set(0, 0, BOARD_Z - 1.8);
  const mystery = paper.piece({ width: 0.95, height: 2.35, print: { blackout: 1 } });
  mystery.object.position.set(0, 0, MYSTERY_Z);
  root.add(apron.object, floor.object, board.object, post.object, mystery.object, crowd.root);
  let cards: Piece[] = [];
  return {
    ...emptyWorld(), root, stands: crowd,
    update: (clock) => crowd.update(clock),
    dispose: () => crowd.dispose(),
    crowd: (mood, power) => crowd.mood(mood, power),
    heat: (level) => crowd.heat(level),
    dressAs(round) {
      const palette = paletteFor(round);
      floor.print({ paper: palette.spot1 });
      apron.print({ paper: palette.spot2 });
      board.print({ paper: palette.cream });
      post.print({ paper: palette.spot2 });
      for (const card of cards) card.dispose();
      cards = standIns(stage, round, palette.night);
      for (const card of cards) root.add(card.object);
      crowd.dress(palette, round);
    },
  };
}
