import type { CameraRig, Ease, Motion, Motions, Shot, StageClock } from "../contract";
import { glide, mix } from "../engine/ease";
import { spring, springAt, type Spring } from "../engine/spring";

const CHANNELS = 9;
/** How much the camera slows with the picture: in slow motion it keeps drifting, in a held frame it nearly stops. */
const OWN_LIFE = 0.35;

export interface GlideOptions { ease?: Ease; delay?: number }

/** The hand on the camera. It is always on its way to one shot, by springs, so it can change its mind at any moment without a stumble. */
export interface Operator {
  /** Look at this from now on. `stiffness`: 3 slow drift, 6 calm move, 10 quick push. With `live` it is asked again every frame. */
  aim(want: () => Shot, stiffness: number, live?: boolean): void;
  /** Ask the current shot again, because the window or the court changed. */
  refresh(): void;
  /** The same, but be there at once, because the phone was turned and the old picture has nothing to do with the new one. */
  snap(): void;
  /** One long move that ends exactly on time, for pages. It grows out of whatever the camera is doing. */
  glide(want: () => Shot, seconds: number, options?: GlideOptions): Motion;
  cut(want: () => Shot): void;
  update(clock: StageClock): void;
}

const read = (shot: Shot, channel: number): number => {
  switch (channel) {
    case 0: return shot.target[0];
    case 1: return shot.target[1];
    case 2: return shot.target[2];
    case 3: return shot.width;
    case 4: return shot.height;
    case 5: return shot.pitch;
    case 6: return shot.yaw;
    case 7: return shot.lens;
    default: return shot.roll ?? 0;
  }
};

export function createOperator(rig: CameraRig, motions: Motions, calm: () => boolean): Operator {
  const springs: Spring[] = Array.from({ length: CHANNELS }, (_, channel) => springAt(read(rig.shot, channel)));
  /** What was written last, and how fast it was moving, so any hand-over keeps its speed. */
  const out = Array.from({ length: CHANNELS }, (_, channel) => read(rig.shot, channel));
  const speed = Array.from({ length: CHANNELS }, () => 0);
  const place: [number, number, number] = [0, 0, 0];
  const put: Shot = { ...rig.shot, target: place };
  let want: () => Shot = () => rig.shot;
  let goal: Shot = { ...rig.shot, target: [...rig.shot.target] };
  let stiffness = 6;
  let live = false;
  let move: { to: Shot; want: () => Shot; share: number } | null = null;

  const write = (seconds: number): void => {
    for (let i = 0; i < CHANNELS; i++) {
      const at = move ? mix((springs[i] as Spring).at, read(move.to, i), move.share) : (springs[i] as Spring).at;
      speed[i] = seconds > 0 ? (at - (out[i] as number)) / seconds : 0;
      out[i] = at;
    }
    place[0] = out[0] as number; place[1] = out[1] as number; place[2] = out[2] as number;
    put.width = out[3] as number; put.height = out[4] as number; put.pitch = out[5] as number; put.yaw = out[6] as number; put.lens = out[7] as number; put.roll = out[8] as number;
    rig.set(put);
  };
  /** The springs take over from a glide exactly where the picture is, at the speed it has. */
  const adopt = (): void => {
    if (!move) return;
    move = null;
    for (let i = 0; i < CHANNELS; i++) { const state = springs[i] as Spring; state.at = out[i] as number; state.speed = speed[i] as number; }
  };
  const settle = (at: Shot): void => { for (let i = 0; i < CHANNELS; i++) { const state = springs[i] as Spring; state.at = read(at, i); state.speed = 0; } };
  const cut = (next: () => Shot): void => { move = null; want = next; goal = next(); live = false; settle(goal); write(0); };

  return {
    cut,
    aim(next, quickness, follow = false) { adopt(); want = next; stiffness = quickness; live = follow; goal = next(); },
    refresh() { goal = want(); if (move) move.to = move.want(); },
    snap() { if (move) { move.to = move.want(); return; } goal = want(); settle(goal); },
    glide(next, seconds, { ease = glide, delay = 0 } = {}) {
      if (calm()) return motions.run(0, () => cut(next), { delay: Math.max(delay, 0.001), group: "scene" });
      let mine: typeof move = null;
      return motions.run(seconds, (share) => {
        if (!mine) { adopt(); mine = { to: next(), want: next, share }; move = mine; }
        if (move !== mine) return;
        mine.share = share;
        if (share < 1) return;
        move = null;
        want = next;
        live = false;
        goal = mine.to;
        settle(goal);
      }, { ease, delay, group: "scene" });
    },
    update(clock) {
      const seconds = clock.rate > 1 ? clock.delta : clock.real * (OWN_LIFE + (1 - OWN_LIFE) * Math.min(clock.rate, 1));
      if (live) goal = want();
      if (calm()) settle(goal);
      else for (let i = 0; i < CHANNELS; i++) spring(springs[i] as Spring, read(goal, i), stiffness, seconds);
      write(seconds);
    },
  };
}
