import { PerspectiveCamera, Vector3 } from "three";
import type { CameraRig, Motion, MotionOptions, Motions, Shot, StageClock, StageFrame } from "../contract";
import { glide } from "./ease";
import { fitShot, viewFor, type View } from "./framing";
import type { Look } from "./look";
import { damp, spring, springAt, wander } from "./spring";

const RADIANS = Math.PI / 180;
const CHANNELS = ["x", "y", "z", "width", "height", "pitch", "yaw", "lens", "roll"] as const;
type Channel = (typeof CHANNELS)[number];
type Pose = Record<Channel, number>;

/** One move in progress. It blends from whatever the moves under it are doing, so a new move never makes the camera stumble. */
interface Blend { to: Partial<Pose>; share: number }

const FRAME_GLIDE = 11;
/** Degrees of orbit from the pointer or the tilt of the phone. */
const LOOK = { yaw: 2.1, pitch: 1.1 } as const;
/** Handheld breathing, in degrees. Felt, not seen. */
const BREATH = { yaw: 0.16, pitch: 0.11, roll: 0.07 } as const;
const SHAKE_FADE = 2.7;

/** The playing picture on a phone, for labs without a director. The real one is worked out from the window by `restShot` in collage/director/shots.ts. */
export const HOME_SHOT: Shot = { target: [0, 1.1, 4.74], width: 6.1, height: 8.7, pitch: 23, yaw: 0, lens: 19 };

export interface DrivenRig extends CameraRig {
  update(clock: StageClock): void;
  resize(next: StageFrame): void;
  setCalm(calm: boolean): void;
  /** 0 to 1, how much of the handheld life is on. It fades out while the stage rests. */
  life: number;
  /** True while the camera itself is moving, by a move, a shake or the player's hand. */
  readonly moving: boolean;
}

const poseOf = (shot: Shot): Pose => ({ x: shot.target[0], y: shot.target[1], z: shot.target[2], width: shot.width, height: shot.height, pitch: shot.pitch, yaw: shot.yaw, lens: shot.lens, roll: shot.roll ?? 0 });
const partOf = (shot: Partial<Shot>): Partial<Pose> => {
  const { target, ...rest } = shot;
  const part: Partial<Pose> = target ? { x: target[0], y: target[1], z: target[2] } : {};
  for (const channel of CHANNELS) if (channel in rest) { const value = rest[channel as keyof typeof rest]; if (typeof value === "number" && Number.isFinite(value)) part[channel] = value; }
  return part;
};

export function createRig(motions: Motions, look: Look, first: StageFrame, startCalm: boolean): DrivenRig {
  const camera = new PerspectiveCamera(HOME_SHOT.lens, 1, 0.5, 120);
  camera.rotation.order = "YXZ";
  const base = poseOf(HOME_SHOT);
  const pose: Pose = { ...base };
  const blends: Blend[] = [];
  const target: [number, number, number] = [...HOME_SHOT.target];
  const shot: Shot = { ...HOME_SHOT, target };
  const view: View = { distance: 30, shiftX: 0, shiftY: 0 };
  let wanted = first;
  const frame: StageFrame = { ...first };
  let calm = startCalm;
  let trauma = 0;
  let time = 0;
  let gliding = false;
  const knock = { across: springAt(), down: springAt() };
  const hand = { yaw: 0, pitch: 0 };
  const probe = new Vector3();

  const settlePose = (): void => {
    for (const channel of CHANNELS) {
      let value = base[channel];
      for (const blend of blends) { const to = blend.to[channel]; if (to !== undefined) value += (to - value) * blend.share; }
      pose[channel] = value;
    }
  };
  /** A finished move becomes the ground the others stand on, and older moves give up the same channels. */
  const land = (done: Blend): void => {
    const at = blends.indexOf(done);
    if (at < 0) return;
    for (const channel of CHANNELS) {
      const to = done.to[channel];
      if (to === undefined) continue;
      base[channel] = to;
      for (let i = 0; i < at; i++) delete (blends[i] as Blend).to[channel];
    }
    blends.splice(at, 1);
  };

  const place = (): void => {
    target[0] = pose.x; target[1] = pose.y; target[2] = pose.z;
    shot.width = pose.width; shot.height = pose.height; shot.pitch = pose.pitch; shot.yaw = pose.yaw; shot.lens = pose.lens; shot.roll = pose.roll;
    viewFor(shot, frame, view);
    const alive = calm ? 0 : rig.life;
    const roughness = trauma * trauma;
    const pitch = (pose.pitch + hand.pitch * LOOK.pitch + (wander(time * 0.9, 1) * BREATH.pitch) * alive + wander(time * 31, 5) * 0.5 * roughness) * RADIANS;
    const yaw = (pose.yaw + hand.yaw * LOOK.yaw + (wander(time * 0.7, 2) * BREATH.yaw) * alive + wander(time * 29, 6) * 0.5 * roughness) * RADIANS;
    const roll = (pose.roll + wander(time * 0.6, 3) * BREATH.roll * alive + wander(time * 27, 7) * 0.9 * roughness) * RADIANS;
    const flat = Math.cos(pitch) * view.distance;
    camera.position.set(pose.x + Math.sin(yaw) * flat, pose.y + Math.sin(pitch) * view.distance, pose.z + Math.cos(yaw) * flat);
    camera.rotation.set(-pitch, yaw, roll);
    camera.fov = pose.lens;
    camera.aspect = frame.width / Math.max(frame.height, 1);
    camera.near = Math.max(view.distance * 0.12, 0.2);
    camera.far = view.distance + 70;
    const jolt = frame.height * 0.02;
    const shiftX = view.shiftX + (knock.across.at + wander(time * 37, 8) * roughness * 0.8) * jolt;
    const shiftY = view.shiftY - (knock.down.at + wander(time * 41, 9) * roughness) * jolt;
    camera.setViewOffset(frame.width, frame.height, shiftX, shiftY, frame.width, frame.height);
    camera.updateMatrixWorld(true);
  };

  const rig: DrivenRig = {
    camera, shot, frame, life: 1,
    get moving() { return blends.length > 0 || gliding || trauma > 0.01 || Math.abs(knock.down.at) + Math.abs(knock.across.at) > 0.01 || look.moving; },
    move(next, seconds, options = {}): Motion {
      const blend: Blend = { to: partOf(next), share: 0 };
      blends.push(blend);
      const length = calm ? 0 : Math.max(seconds, 0);
      const settings: MotionOptions = { group: "camera", ...options, ease: options.ease ?? glide };
      const motion = motions.run(length, (share) => { blend.share = share; }, settings);
      /* A cancelled move keeps the place it had reached, so nothing jumps. */
      void motion.done.then(() => {
        if (blend.share !== 1) for (const channel of CHANNELS) if (blend.to[channel] !== undefined) blend.to[channel] = pose[channel];
        blend.share = 1;
        land(blend);
      });
      if (length === 0 && !options.delay) { blend.share = 1; land(blend); settlePose(); place(); }
      return motion;
    },
    set(next) {
      blends.length = 0;
      base.x = next.target[0]; base.y = next.target[1]; base.z = next.target[2];
      base.width = next.width; base.height = next.height; base.pitch = next.pitch; base.yaw = next.yaw; base.lens = next.lens; base.roll = next.roll ?? 0;
    },
    fit: (points, angle, margin) => fitShot(points, angle, wanted, margin),
    shake(power) { if (!calm) trauma = Math.min(1, Math.max(trauma, 0) + Math.max(power, 0)); },
    kick(power, down = 1, right = 0) { if (!calm) { knock.down.speed += power * down * 42; knock.across.speed += power * right * 42; } },
    worldAt(x, y, depth, into) {
      probe.set((x / frame.width) * 2 - 1, 1 - (y / frame.height) * 2, 0.5).unproject(camera);
      into.copy(probe).sub(camera.position);
      camera.getWorldDirection(probe);
      return into.multiplyScalar(depth / Math.max(into.dot(probe), 1e-5)).add(camera.position);
    },
    screenOf(point) {
      camera.getWorldDirection(probe);
      const depth = probe.x * (point.x - camera.position.x) + probe.y * (point.y - camera.position.y) + probe.z * (point.z - camera.position.z);
      probe.copy(point).project(camera);
      return { x: ((probe.x + 1) / 2) * frame.width, y: ((1 - probe.y) / 2) * frame.height, depth };
    },
    resize(next) {
      const turned = next.width !== frame.width || next.height !== frame.height;
      wanted = { ...next };
      if (turned || calm) Object.assign(frame, wanted);
      else gliding = true;
    },
    setCalm(next) { calm = next; if (calm) { trauma = 0; Object.assign(frame, wanted); } },
    update(clock) {
      const seconds = clock.real;
      time += seconds;
      trauma = Math.max(0, trauma - SHAKE_FADE * seconds);
      spring(knock.down, 0, 26, seconds);
      spring(knock.across, 0, 26, seconds);
      hand.yaw = calm ? 0 : damp(hand.yaw, look.x, 5, seconds);
      hand.pitch = calm ? 0 : damp(hand.pitch, look.y, 5, seconds);
      if (gliding) {
        let left = 0;
        for (const side of ["top", "right", "bottom", "left"] as const) { frame[side] = damp(frame[side], wanted[side], FRAME_GLIDE, seconds); left = Math.max(left, Math.abs(frame[side] - wanted[side])); }
        frame.keyboard = wanted.keyboard;
        if (left < 0.4) { Object.assign(frame, wanted); gliding = false; }
      }
      settlePose();
      place();
    },
  };
  settlePose();
  place();
  return rig;
}
