import { Group, Vector3 } from "three";
import {
  BASELINE_Z, BOARD_Z, COURT_HALF_WIDTH, FIGURE_HEIGHT, HALF_COURT_Z, MYSTERY_Z, RIM_HEIGHT, paletteFor, rankDistance,
  type Cast, type CreateCast, type CreateWorld, type GuessView, type Motion, type Piece, type Shot, type StageContext, type World,
} from "../../contract";
import { slap, SLAP_CONTACT, unfold } from "../../engine/ease";
import { AMBIENT } from "../../engine/motions";
import { randomOf } from "../../engine/random";
import type { Heard, Moment } from "../moments";
import { greetFor, TIMING } from "../timing";
import { createDoll, learnLooks, secondsAt, type Doll } from "./doll";

/** Bare cards that keep the times and tell the moments of the real world and cast. For tuning the camera and for tests. */
interface Telling { listen(heard: Heard): () => void }

function createTeller(): Telling & { tell(moment: string, at: Vector3, power?: number, id?: string | null): void } {
  const ears = new Set<Heard>();
  return {
    listen(heard) { ears.add(heard); return () => { ears.delete(heard); }; },
    tell(moment, at, power = 1, id = null) { const told: Moment = { moment, at, power, id }; for (const ear of [...ears]) ear(told); },
  };
}

const FAR_EDGE = -7.6;
const PAGE = 22.4;

export const createCardWorld = ((stage: StageContext): World & Telling & { shotFor(state: string): Shot; lineUpAt: Vector3 } => {
  const { paper, motions, rig } = stage;
  const root = new Group();
  const { listen, tell } = createTeller();
  const floor = paper.piece({ width: COURT_HALF_WIDTH * 2, height: HALF_COURT_Z - BASELINE_Z, print: { paper: paletteFor(1).spot1 }, castShadow: false });
  floor.object.rotation.x = -Math.PI / 2;
  floor.object.position.set(0, 0, HALF_COURT_Z);
  const board = paper.piece({ width: 1.9, height: 1.3 });
  board.object.position.set(0, RIM_HEIGHT - 0.1, BOARD_Z);
  const page = paper.piece({ width: 19, height: PAGE, print: { paper: paletteFor(0).spot2 }, castShadow: false });
  page.object.position.set(0, 0.02, FAR_EDGE);
  root.add(floor.object, board.object, page.object);
  const middle = new Vector3();

  const show = (seconds: number, beats: readonly (readonly [string, number])[], round: number | null): Motion => {
    motions.finishGroup("book");
    for (const [moment, at] of beats) void motions.wait(at, "book").done.then(() => tell(moment, middle));
    if (round !== null) { floor.print({ paper: paletteFor(round).spot1 }); board.print({ paper: paletteFor(round).cream }); }
    return motions.run(stage.calm ? 0 : seconds, (share) => {
      const up = Math.min(1, share * 1.6);
      page.object.rotation.x = round === null ? -Math.PI / 2 : -Math.PI / 2 + (Math.PI / 2) * up;
      board.object.rotation.x = round === null ? Math.PI / 2 : (Math.PI / 2) * (1 - unfold(Math.max(0, share * 2 - 1)));
    }, { group: "book" });
  };
  return {
    root, listen, lineUpAt: new Vector3(0, 0, 8),
    shotFor: (state) => rig.fit([new Vector3(-4.7, 0, -1), new Vector3(4.7, 0, 12)], { pitch: state === "cover" ? 74 : 14, yaw: 0, lens: 24 }),
    update: () => undefined, dispose: () => { for (const piece of [floor, board, page]) piece.dispose(); },
    cover: () => show(TIMING.cover, [], null),
    open: (round) => show(TIMING.open, [["lift", 0.12], ["flaps", 0.55], ["upright", 0.95], ["stand", 1], ["board", 1.25], ["net", 1.5]], round.index),
    turn: (round) => show(TIMING.turn, [["corner", 0], ["lift", 0.25], ["upright", 1.05], ["board", 1.25], ["tape", 1.6]], round.index),
    finale: () => show(TIMING.finale, [["lift", 0.25], ["upright", 1.1], ["shut", 1.5]], 7),
    swish: () => undefined, rattle: () => undefined, stomp: () => undefined, reach: () => undefined, crowd: () => undefined, heat: () => undefined, floorAt: () => 0,
  };
}) satisfies CreateWorld;

interface Card { piece: Piece; id: string; state: "cut" | "air" | "down" }

interface CardHero { feet: Vector3; tall: number; ball: Vector3 | null; scoresIn: number | null }
export const createCardCast = ((stage: StageContext): Cast & Telling & { hero: CardHero | null } => {
  const { paper, motions, clock } = stage;
  const root = new Group();
  const { listen, tell } = createTeller();
  const cards = new Map<string, Card>();
  const spot = new Vector3(0, 0, MYSTERY_Z);
  const mystery = paper.piece({ width: 0.95, height: FIGURE_HEIGHT, print: { blackout: 1 }, flex: 4 });
  mystery.object.position.copy(spot);
  root.add(mystery.object);
  let player: Piece | null = null;
  let doll: Doll | null = null;
  let flight: Cast["flight"] = null;
  const hero: CardHero = { feet: spot.clone(), tall: FIGURE_HEIGHT, ball: null, scoresIn: null };
  let told = false;
  void learnLooks(stage);

  const cardOf = (id: string, tint: string): Card => {
    const known = cards.get(id);
    if (known) return known;
    const piece = paper.piece({ width: 0.8, height: 2, print: { paper: tint } });
    root.add(piece.object);
    const card: Card = { piece, id, state: "cut" };
    cards.set(id, card);
    return card;
  };
  const drop = (id: string): void => { cards.get(id)?.piece.object.removeFromParent(); cards.get(id)?.piece.dispose(); cards.delete(id); };
  const placeFor = (guess: GuessView): Vector3 => {
    const away = rankDistance(guess.rank, guess.zone);
    const lean = (randomOf(guess.id, 3) - 0.5) * (guess.zone === "rim" ? 2.4 : 1);
    return new Vector3(Math.sin(lean) * away * 0.7 + lean, 0, MYSTERY_Z + Math.cos(lean) * away);
  };
  const fly = (card: Card, to: Vector3, seconds: number, high: number): Promise<void> => {
    const from = card.piece.object.position.clone();
    card.state = "air";
    return motions.run(stage.calm ? 0 : seconds, (share) => {
      card.piece.object.position.lerpVectors(from, to, share);
      card.piece.object.position.y += high * 4 * share * (1 - share);
      card.piece.object.rotation.set((1 - share) * 1.2, share * Math.PI * 2, 0);
    }).done;
  };
  const uncover = (tint: string, tall: number): void => {
    mystery.object.visible = false;
    player?.dispose();
    player?.object.removeFromParent();
    player = paper.piece({ width: 1, height: tall, print: { paper: tint } });
    player.object.position.copy(spot);
    root.add(player.object);
    hero.tall = tall;
    hero.feet.copy(spot);
    told = true;
  };
  const cover = (): void => { player?.object.removeFromParent(); player?.dispose(); doll?.dispose(); [player, doll] = [null, null]; told = false; mystery.object.visible = true; };
  /** The real move of this player from the first step on, with a word at every contact. */
  const perform = async (body: Doll): Promise<void> => {
    const { finish, after, scores } = body;
    const { leave = 4, land = finish.steps - 4 } = finish.beats;
    const step = (from: number, to: number): Promise<void> => motions.run(secondsAt(to - from), (share) => {
      const at = from + (to - from) * share;
      body.show(finish, at);
      hero.feet.copy(body.feet);
      hero.ball = body.ball.y > -5 ? body.ball : null;
      hero.scoresIn = Math.max(secondsAt(scores - at), 0);
    }).done;
    tell("crouch", body.feet);
    await step(0, leave);
    tell("takeoff", body.feet);
    const top = leave + (Math.min(scores, land) - leave) * 0.45;
    await step(leave, top);
    tell("hang", body.feet);
    const order = [["slam", scores], ["land", land]] as const;
    let at = top;
    for (const [moment, when] of [...order].sort((one, two) => one[1] - two[1])) { await step(at, when); at = when; clock.strike(); tell(moment, moment === "slam" ? new Vector3(0, RIM_HEIGHT, 0) : body.feet, moment === "land" ? body.weight : 1); }
    tell("celebrate", body.feet);
    [hero.ball, hero.scoresIn] = [null, null];
    void motions.run(secondsAt(after.steps), (share) => body.show(after, share * after.steps), { group: AMBIENT });
  };

  return {
    root, listen, count: 0,
    get flight() { return flight; },
    get hero() { return told ? hero : null; },
    update() { if (clock.stepped) mystery.object.rotation.z = Math.sin(clock.pose * 1.3) * 0.006; },
    dispose() { for (const id of [...cards.keys()]) drop(id); mystery.dispose(); player?.dispose(); },
    cut(pick) {
      const card = cardOf(pick.id, stage.palette.spot2);
      card.piece.object.position.set(0, 0.2, 10.6);
      return motions.run(1e9, () => { if (card.state === "cut") card.piece.object.rotation.z = Math.sin(clock.now * 9) * 0.08; }, { group: AMBIENT });
    },
    land(guess) {
      const card = cardOf(guess.id, stage.palette.spot2);
      const to = placeFor(guess);
      const from = card.piece.object.position.clone();
      const mine = { from, to, share: 0, zone: guess.zone };
      flight = mine;
      const seconds = TIMING.flight[guess.zone];
      tell("throw", from, 1, guess.id);
      void motions.run(seconds, (share) => { mine.share = share; });
      const shown = fly(card, to, seconds, 2.4).then(() => { if (flight === mine) flight = null; card.state = "down"; clock.strike(); tell("slap", to, 1, guess.id); });
      const done = shown.then(() => motions.run(TIMING.settle, (share) => { card.piece.object.scale.y = 1 - 0.3 * (1 - slap(SLAP_CONTACT + share * (1 - SLAP_CONTACT))); }).done).then(() => tell("settle", to, 1, guess.id));
      return { shown, done };
    },
    putBack(pick) { return { ...motions.wait(TIMING.putBack), done: motions.wait(TIMING.putBack).done.then(() => drop(pick.id)) }; },
    place(round) { cover(); if (round.answer) uncover(stage.palette.spot2, 2.5); for (const guess of round.guesses) { const card = cardOf(guess.id, stage.palette.spot2); card.state = "down"; card.piece.object.position.copy(placeFor(guess)); } },
    clear() { cover(); for (const id of [...cards.keys()]) drop(id); },
    reveal(answer) {
      const { solve, pass } = TIMING;
      const tall = 1.75 + randomOf(answer.id, 9) * 1.2;
      if (answer.how === "passed") {
        const shown = motions.wait(pass.peel).done.then(() => { uncover("#ddd0b4", tall); tell("peel", spot); });
        return { shown, done: shown.then(() => motions.wait(pass.rest).done) };
      }
      const shown = (async (): Promise<void> => {
        const card = cards.get(answer.id);
        if (card) await fly(card, new Vector3(0, 1, MYSTERY_Z + 0.2), solve.fly, 0.8);
        drop(answer.id);
        tell("hit", new Vector3(0, 1.3, MYSTERY_Z));
        for (const other of cards.values()) {
          const { object } = other.piece;
          void motions.run(0.25, (share) => { object.rotation.x = (-Math.PI / 2) * share * share; }, { delay: object.position.distanceTo(spot) * 0.03 });
        }
        await motions.wait(solve.crack + solve.rip).done;
        uncover(stage.palette.spot1, tall);
        tell("ripped", spot);
      })();
      const done = shown.then(async () => {
        player?.object.removeFromParent();
        doll?.dispose();
        doll = createDoll(stage, answer, stage.palette.spot1);
        root.add(doll.root);
        hero.tall = doll.tall;
        await motions.wait(greetFor(secondsAt(doll.finish.beats.leave ?? 4))).done;
        await perform(doll);
      });
      return { shown, done };
    },
    alert(level) { mystery.object.scale.y = 1 + level * 0.03; },
    focus: () => undefined,
    lineUp: () => motions.wait(0.8),
  };
}) satisfies CreateCast;
