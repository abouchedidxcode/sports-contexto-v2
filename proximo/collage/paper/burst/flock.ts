import { InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, DoubleSide, Vector3, Vector4 } from "three";
import type { BurstKind } from "../../contract/paper";
import type { StageClock } from "../../contract/engine";
import { registerCaster } from "../light/sun";
import type { Sun } from "../light/sun";
import type { SharedInk } from "../press/material";
import { printColour } from "../press/material";
import type { Random } from "../seed";
import { FLIGHT, FLOCK_FRAGMENT, FLOCK_VERTEX } from "./shaders";

interface Kind {
  code: number;
  capacity: number;
  /** How many fly for every one that was asked for. A few big ones say more than a cloud of crumbs. */
  share: number;
  size: readonly [number, number];
  gravity: number;
  drag: number;
  /** Seconds, or for paper that lands the time it stays on the floor. */
  life: readonly [number, number];
  lands: boolean;
  /** Width and height of the sheet, and the share that glides down like a leaf. The others tumble. */
  shape: readonly [number, number];
  glides: number;
  speed: number;
}

const KINDS: Record<BurstKind, Kind> = {
  dust: { code: 0, capacity: 40, share: 0.36, size: [0.2, 0.55], gravity: 0.5, drag: 6.5, life: [0.42, 0.8], lands: false, shape: [1, 1], glides: 0, speed: 1 },
  scraps: { code: 1, capacity: 90, share: 0.8, size: [0.2, 0.56], gravity: 6.6, drag: 2.9, life: [1.6, 4.5], lands: true, shape: [1, 0.72], glides: 0.55, speed: 1.25 },
  confetti: { code: 2, capacity: 170, share: 0.75, size: [0.16, 0.36], gravity: 5, drag: 2.7, life: [1.2, 4], lands: true, shape: [1, 0.55], glides: 0.35, speed: 1.1 },
  dots: { code: 3, capacity: 70, share: 0.6, size: [0.06, 0.24], gravity: 0.4, drag: 5.5, life: [0.35, 0.75], lands: false, shape: [1, 1], glides: 0, speed: 1.35 },
};

/** Just above the floor, so paper never sinks into it. */
const FLOOR = 0.014;

export interface Toss {
  count?: number;
  power?: number;
  tints?: readonly string[];
  up?: number;
  spread?: number;
  /** Everything flies off to the left and right at least this far, in world units, so what is behind it stays in sight. */
  aside?: number;
  /** Largest scrap, in world units. */
  most?: number;
}
export interface Flock {
  readonly mesh: Mesh;
  throwUp(at: Vector3, options: Toss, seconds: number): void;
  update(clock: StageClock): void;
  dispose(): void;
}

/** One pool of flying paper of one kind. It costs one draw call while anything flies or lies, and nothing when it is empty. */
export function createFlock(kind: BurstKind, shared: SharedInk, sun: Sun, random: Random, share: number): Flock {
  const recipe = KINDS[kind];
  const capacity = Math.max(8, Math.round(recipe.capacity * share));
  const sheet = new PlaneGeometry(1, 1, recipe.lands ? 4 : 1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = sheet.index;
  geometry.setAttribute("position", sheet.getAttribute("position"));
  const [birth, throwV, paint, fall] = ["birth", "throwV", "paint", "fall"].map((name) => {
    const attribute = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    geometry.setAttribute(name, attribute);
    return attribute;
  }) as [InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute];
  for (let i = 0; i < capacity; i++) { birth.setW(i, -1e6); fall.setXYZW(i, 1, 1, 0.001, 0); }
  geometry.instanceCount = capacity;
  const [now, pose] = [{ value: 0 }, { value: 0 }];
  const shape = { value: new Vector4(recipe.shape[0], recipe.shape[1], recipe.lands ? 0 : 1, recipe.glides) };
  const material = new ShaderMaterial({ uniforms: { ...shared, uNow: now, uPose: pose, uShape: shape, uKind: { value: recipe.code } }, vertexShader: FLOCK_VERTEX, fragmentShader: FLOCK_FRAGMENT, side: DoubleSide });
  material.alphaToCoverage = true;
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.castShadow = recipe.lands;
  const shade = recipe.lands ? sun.placedMaterial(FLIGHT, { uNow: now, uPose: pose, uShape: shape }) : null;
  if (shade) registerCaster(mesh, () => geometry, shade);
  let next = 0;
  let last = -1;
  let moving = -1;
  const tone = new Vector3();
  return {
    mesh,
    throwUp(at, { count = 24, power = 1, tints = ["#f4e9d0"], up = 1, spread = 1, aside: clear = 0, most = recipe.size[1] }, seconds) {
      now.value = pose.value = seconds;
      const total = Math.min(capacity, Math.ceil(count * recipe.share));
      const start = random() * Math.PI * 2;
      for (let i = 0; i < total; i++) {
        const slot = next;
        next = (next + 1) % capacity;
        /* Evenly around with some disorder, so a small number still looks like a burst and not like a lump. */
        const angle = start + ((i + random() * 1.6) / total) * Math.PI * 2 * 2.4;
        const wide = (0.12 + 0.88 * random() ** 0.7) * 3.4 * power * spread * recipe.speed;
        const rise = (0.5 + random() * 2.9) * power * up * 1.6 * recipe.speed;
        const [across, along] = [Math.cos(angle), Math.sin(angle)];
        /* Air stops everything after its speed divided by the drag. */
        const sideways = clear > 0 ? Math.sign(across || 1) * (clear * recipe.drag + Math.abs(across) * wide) : across * wide;
        const forward = along * wide * (clear > 0 ? 0.45 : 1);
        const size = recipe.size[0] + random() ** 1.6 * (Math.max(most, recipe.size[0]) - recipe.size[0]);
        const from = Math.max(at.y + random() * 0.1 * up, FLOOR + 0.02);
        const stay = recipe.life[0] + random() * (recipe.life[1] - recipe.life[0]);
        const lands = recipe.lands ? landing(from, rise, recipe.gravity, recipe.drag) : stay;
        const life = recipe.lands ? lands + stay : stay;
        birth.setXYZW(slot, at.x + across * 0.12 * spread, from, at.z + along * 0.12 * spread, seconds);
        throwV.setXYZW(slot, sideways, rise, forward, size);
        printColour(tints[Math.floor(random() * tints.length)] ?? "#f4e9d0", tone);
        paint.setXYZW(slot, tone.x, tone.y, tone.z, random());
        fall.setXYZW(slot, recipe.gravity, recipe.drag, life, lands);
        last = Math.max(last, seconds + life);
        moving = Math.max(moving, seconds + lands);
      }
      for (const attribute of [birth, throwV, paint, fall]) attribute.needsUpdate = true;
      mesh.visible = true;
      if (shade) sun.touch();
    },
    update(clock) {
      if (!mesh.visible) return;
      now.value = clock.now;
      pose.value = Math.min(clock.step, clock.now);
      if (clock.now > last) { mesh.visible = false; if (shade) sun.touch(); return; }
      if (shade && clock.stepped && clock.step <= last + 0.2) sun.touch();
    },
    dispose() { sheet.dispose(); geometry.dispose(); material.dispose(); shade?.dispose(); mesh.removeFromParent(); },
  };
}

/** Stage seconds until a scrap thrown from this height reaches the floor. */
function landing(from: number, rise: number, gravity: number, drag: number): number {
  const heightAt = (t: number): number => from - (gravity / drag) * t + ((rise + gravity / drag) * (1 - Math.exp(-drag * t))) / drag;
  let low = 0;
  let high = 12;
  for (let i = 0; i < 18; i++) { const middle = (low + high) / 2; if (heightAt(middle) > FLOOR) low = middle; else high = middle; }
  return low;
}
