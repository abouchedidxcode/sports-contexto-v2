import { Group, Vector3 } from "three";
import type { AnswerView, StageClock, StageContext } from "../../contract";
import { createBall } from "../../ball";
import type { Leaf } from "../book/leaf";
import { DELAY, type PenInk } from "../pen/ink";
import type { Shade } from "../print/shade";
import { createContact } from "./contact";
import { SEVEN, stranger, type Member, type Size } from "./people";
import type { CoverPlan } from "./places";
import { createRow } from "./row";
import { ballAt, BREATHS, DRIBBLE, linked, WAVES } from "./stance";
import { heightOf } from "./tapes";

/** Seven people on the cover, hand in hand. They breathe, one of them dribbles, and now and then a wave runs through all of their hands. */
export interface Seven {
  readonly root: Group;
  /** What the plan has to know about them. */
  readonly sizes: readonly Size[];
  dress(chain: readonly AnswerView[]): void;
  /** Take these places. `sharp` is how many dots of the screen a page unit fills. */
  stand(plan: CoverPlan, sharp: number): void;
  /** Drawings since a wave began, for everything that hangs on their hands. */
  readonly beat: number;
  /** Everybody is there, so their hands can be taped. */
  readonly taped: boolean;
  update(clock: StageClock): void;
  /** The cover is on its way: 0 it lies there, 1 it is open. */
  lift(open: number): void;
  put(): void;
  restore(): void;
  dispose(): void;
}

/** Twelfths of a second from one wave to the next. A whole number of dribbles, so the ball is always in the hand when it starts. */
const EVERY = 96;
/** How long everybody holds a breath, in twelfths. No two the same, so they never move together. */
const HOLD = [3, 7, 9, 8, 10, 6, 9] as const;
/** Twelfths between two people who are glued on, and how far one is still away on the way down. */
const NEXT = 2;
const AWAY = [1, 0.36] as const;
/** The ball floats over the page by as much as the cover is drawn in front of what lies under it. */
const OVER = 1.05;
/** Tangent of the angle the camera looks down at the page with. */
const STEEP = Math.tan((80 * Math.PI) / 180);

export function createSeven(stage: StageContext, shade: Shade, press: PenInk, page: Leaf, glued: Pick<Leaf, "uniforms">): Seven {
  const root = new Group();
  root.name = "the seven and their ball";
  const strangers = Array.from({ length: SEVEN }, (_, place) => stranger(stage, place));
  const contact = createContact(stage, shade, press);
  const row = createRow(shade, glued);
  const ball = createBall(stage);
  row.mesh.renderOrder = 2;
  root.add(row.mesh, ball.object);
  let members: readonly Member[] = strangers;
  let plan: CoverPlan | null = null;
  let laid = "";
  let canPrint = false;
  let gone = false;
  /** The held pose at which the first of them came down, and the last. */
  let began = -1;
  let pose = 0;
  let beat = 0;
  let leaving = 0;
  const [at, facing] = [new Vector3(), new Vector3()];
  void stage.figures.ready.then(() => { if (gone) return; canPrint = true; stage.wake(2); }, (error: unknown) => stage.report(error, "people on the cover"));

  /** How far somebody is still in the air, null as long as nobody has picked them up. */
  const awayOf = (person: number): number | null => {
    if (began < 0) return null;
    const since = pose - began - person * NEXT;
    return stage.calm ? 0 : since < 0 ? null : AWAY[since] ?? 0;
  };
  const landed = (): number => began + (SEVEN - 1) * NEXT + AWAY.length;

  const drawingOf = (person: number): number => {
    if (stage.calm) return 0;
    const wave = beat - person * DELAY;
    if (wave >= 1 && wave <= WAVES) return BREATHS + wave - 1;
    if (person === 0) return DRIBBLE.drawing[pose % 12] ?? 0;
    return Math.floor((pose + person * 5) / (HOLD[person] ?? 8)) % BREATHS;
  };

  const show = (): void => {
    for (let person = 0; person < SEVEN; person++) {
      const away = awayOf(person);
      row.show(person, away === null ? null : contact.cell(person, drawingOf(person)), away ?? 1);
    }
  };

  const bounce = (): void => {
    const [first, place] = [members[0], plan?.people[0]];
    const there = first && place && began >= 0 && (awayOf(0) ?? 1) === 0;
    ball.object.visible = Boolean(there);
    if (!first || !place || !there) { row.ball(0, 0, 0); return; }
    const twelfth = stage.calm ? 0 : pose % 12;
    const [x, y] = ballAt(first.bones, twelfth);
    const [px, py] = [place.x + x * place.size, place.y - y * place.size];
    const over = OVER * (1 - leaving * 0.6);
    page.point(px, over, py + (over / STEEP) * (1 - leaving), at, facing);
    const eye = stage.rig.camera.position;
    const seen = (facing.x * (eye.x - at.x) + facing.y * (eye.y - at.y) + facing.z * (eye.z - at.z)) / eye.distanceTo(at);
    ball.object.visible = seen > 0.3;
    const turn = (twelfth / 12) * Math.PI;
    ball.place(at, [Math.sin(turn / 2 + 0.3), 0, 0, Math.cos(turn / 2 + 0.3)]);
    ball.object.scale.setScalar(place.size);
    row.ball(px, py, place.size * ball.radius * (seen > 0.3 ? 1 : 0));
  };

  return {
    root,
    get sizes() { return members.map(({ size }) => size); },
    get beat() { return beat; },
    get taped() { return stage.calm ? began >= 0 : began >= 0 && pose > landed(); },
    dress() { members = strangers; },
    stand(next, sharp) {
      plan = next;
      const deep = next.people.some(({ row: which }) => which > 0);
      const wanted = next.size * sharp;
      /* The same people in the same places need no new drawings, only a little more or less room. */
      const name = `${members.map(({ id, manner }) => `${id}${manner}`).join()} ${deep}`;
      if (name !== laid || wanted > contact.sharp * 1.5) {
        laid = name;
        contact.lay(members.map((member, i) => ({ member, move: linked(i, next.people[i]?.hands ?? { left: "hang", right: "hang" }) })), next.size, wanted);
      }
      row.order([[4, 5, 6], [0, 1, 2, 3]].map((people) => people.filter((person) => (next.people[person]?.row ?? 0) > 0)).concat([next.people.flatMap(({ row: which }, i) => (which === 0 ? [i] : []))]));
      next.people.forEach(({ x, y, size, row: which }, i) => row.place(i, contact.room(i), x, y, size, heightOf(which)));
      show();
    },
    update(clock) {
      if (!plan) return;
      if (canPrint && !contact.complete && !(stage.calm && contact.cell(SEVEN - 1, 0))) {
        contact.print(contact.texture ? 1 : SEVEN);
        row.sheet(contact.texture, contact.sharp, contact.width, contact.height);
        if (began < 0) began = clock.pose + 1;
        stage.wake(0.5);
      }
      if (!clock.stepped && pose === clock.pose && leaving === 0) return;
      pose = clock.pose;
      const since = pose - Math.ceil((landed() + 10) / 12) * 12;
      beat = stage.calm || !contact.complete || began < 0 || since < 0 ? 0 : (since % EVERY) + 1;
      show();
      bounce();
    },
    lift(open) { leaving = Math.min(1, open * 4); },
    put() { contact.release(); laid = ""; leaving = 0; ball.object.visible = false; },
    restore() { contact.restore(); },
    dispose() { gone = true; contact.dispose(); row.dispose(); ball.dispose(); root.removeFromParent(); },
  };
}
