import type { CameraRig, Motion, MotionOptions, Shot, StageClock } from "../contract";
import { spring, springAt, type Spring } from "../engine/spring";

const CHANNELS = 8;
/** How much the camera slows with the picture: in slow motion it keeps drifting, in a held frame it nearly stops. */
const OWN_LIFE = 0.35;

/** The hand on the camera. It is always on its way to one shot, by springs, so it can change its mind at any moment without a stumble. */
export interface Operator {
  /** Look at this from now on. `stiffness`: 3 slow drift, 6 calm move, 10 quick push. With `live` it is asked again every frame. */
  aim(want: () => Shot, stiffness: number, live?: boolean): void;
  /** Ask the current shot again, because the window or the court changed. */
  refresh(): void;
  /** One long move with a fixed end, for pages. The operator takes over where it ends. */
  glide(want: Shot, seconds: number, options?: MotionOptions): Motion;
  cut(want: Shot): void;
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
    default: return shot.lens;
  }
};

export function createOperator(rig: CameraRig, calm: () => boolean): Operator {
  const springs: Spring[] = Array.from({ length: CHANNELS }, (_, channel) => springAt(read(rig.shot, channel)));
  const place: [number, number, number] = [0, 0, 0];
  const put: Shot = { ...rig.shot, target: place };
  let want: (() => Shot) | null = null;
  let goal: Shot = rig.shot;
  let stiffness = 6;
  let live = false;
  let gliding = 0;

  const write = (): void => {
    const at = (channel: number): number => (springs[channel] as Spring).at;
    place[0] = at(0); place[1] = at(1); place[2] = at(2);
    put.width = at(3); put.height = at(4); put.pitch = at(5); put.yaw = at(6); put.lens = at(7);
    rig.set(put);
  };
  /** Takes the camera over where it is now, with the speed it has. */
  const adopt = (seconds: number): void => {
    for (let i = 0; i < CHANNELS; i++) {
      const state = springs[i] as Spring;
      const at = read(rig.shot, i);
      state.speed = seconds > 0 ? (at - state.at) / seconds : 0;
      state.at = at;
    }
  };

  const settle = (at: Shot): void => { for (let i = 0; i < CHANNELS; i++) { const state = springs[i] as Spring; state.at = read(at, i); state.speed = 0; } };

  return {
    aim(next, quickness, follow = false) { want = next; stiffness = quickness; live = follow; goal = next(); },
    refresh() { if (want) goal = want(); },
    glide(shot, seconds, options) {
      want = () => shot;
      goal = shot;
      live = false;
      gliding += 1;
      const motion = rig.move(shot, seconds, { ...options, group: "scene" });
      void motion.done.then(() => { gliding -= 1; if (gliding === 0) settle(goal); });
      return motion;
    },
    cut(shot) {
      want = () => shot;
      goal = shot;
      live = false;
      settle(shot);
      write();
    },
    update(clock) {
      const seconds = clock.rate > 1 ? clock.delta : clock.real * (OWN_LIFE + (1 - OWN_LIFE) * Math.min(clock.rate, 1));
      if (gliding > 0) { adopt(clock.real); return; }
      if (live && want) goal = want();
      if (calm()) settle(goal);
      else for (let i = 0; i < CHANNELS; i++) spring(springs[i] as Spring, read(goal, i), stiffness, seconds);
      write();
    },
  };
}
