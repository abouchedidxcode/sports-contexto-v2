import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Group, Mesh, Quaternion, ShaderMaterial, Sphere, Vector2, Vector3, Vector4 } from "three";
import type { IUniform, Texture } from "three";
import { RIP } from "../../contract/paper";
import type { Point, Tear, TearOptions, TearPart } from "../../contract/paper";
import { ORDER } from "../light/order";
import { registerCaster } from "../light/sun";
import type { PressRoom } from "../piece";
import { printColour, STOCK_TINT } from "../press/material";
import { hashText, seeded } from "../seed";
import type { CrackPlan, Sector } from "./cracks";
import { paced, peelPlan, starPlan } from "./cracks";
import { courseOf, crackFront, flown, landingTime, lying, momentOf, secondsAt, secondsInAll, smooth, tumbled } from "./motion";
import type { Course, Moment } from "./motion";
import { MOST_CRACKS, RIP_FRAGMENT, RIP_VERTEX } from "./print";
import { cutStrips } from "./strips";
import type { Strip, StripCut } from "./strips";

/** Room beside every crack for its wandering and its fibre, as a share of how far it wanders. */
const SPARE = 1.25;
const FIBRE: Record<TearOptions["manner"], readonly [number, number]> = { hit: [0.05, 0.016], peel: [0.036, 0.014] };
const WANDER: Record<TearOptions["manner"], number> = { hit: 0.2, peel: 0.09 };
/** Strips lie this far above each other, so two that overlap never flicker. */
const LAYER = 0.004;
/** The black sheet is drawn this far in front of what it covers. Its shadow falls from where the covered card is, so it does not print dots on it. */
const COVER = 0.035;

/** Small bits that fly off a blow: some when it cracks, more when it bursts open. */
const BITS = [{ after: 0, count: 6, power: 0.7, up: 0.7 }, { after: RIP.cracked, count: 13, power: 1.05, up: 0.75 }] as const;

/** They fly at least this far to the side: past the arms, still in the picture on a phone. */
const BESIDE = 0.5;

/** `dark` holds only the strips that cast a shadow right now. */
interface Sheet { mesh: Mesh<BufferGeometry, ShaderMaterial>; cut: StripCut; courses: Course[]; position: BufferAttribute; normal: BufferAttribute; dark: BufferGeometry }
/** The first colour has to shine, so a strip only casts a shadow once it is on the far side of the light or low enough to miss the player. */
const SHADE = { after: 0.1, beside: 0.45, low: 0.75 } as const;

const [up, centre, offset, probe, point, facing] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const [turn, rest] = [new Quaternion(), new Quaternion()];
const bent = { along: 0, lift: 0, angle: 0 };

/** Roll a point of the strip over the hinge line. Nothing stretches: what leaves the plane is taken off the length. */
function roll(along: number, moment: Moment): void {
  const free = moment.hinge - along;
  if (free <= 0) { bent.along = along; bent.lift = 0; bent.angle = 0; return; }
  const angle = Math.min(free / moment.radius, moment.most);
  const straight = Math.max(free - moment.radius * moment.most, 0);
  bent.along = moment.hinge - moment.radius * Math.sin(angle) - straight * Math.cos(angle);
  bent.lift = moment.radius * (1 - Math.cos(angle)) + straight * Math.sin(angle);
  bent.angle = angle;
}

function planFor(options: TearOptions, parts: readonly TearPart[], random: () => number): CrackPlan {
  const first = parts[0] as TearPart;
  const [sine, cosine] = [Math.sin(first.turn ?? 0), Math.cos(first.turn ?? 0)];
  const place = ([x, y]: Point): Point => {
    const [across, along] = [(x - (first.origin?.[0] ?? 0.5)) * first.height * first.shape.aspect, ((first.origin?.[1] ?? 1) - y) * first.height];
    return [across * cosine - along * sine + (first.at?.[0] ?? 0), across * sine + along * cosine + (first.at?.[1] ?? 0)];
  };
  const from = place(options.from);
  if (options.manner === "hit") return starPlan(from, options.strips ?? 8, random);
  const centreOf = place([0.5, 0.5]);
  const [wide, tall] = [first.height * first.shape.aspect, first.height];
  return peelPlan(from, centreOf, Math.abs(centreOf[1] - from[1]) > Math.abs(centreOf[0] - from[0]) ? [tall, wide] : [wide, tall], options.strips ?? 4, random);
}

/** Paper that rips off: cracks run out from the blow, strips curl away from it, hang on by their last fibres, tear loose, fly and land. */
export function createTear(room: PressRoom, options: TearOptions): Tear {
  const { manner } = options;
  const parts: readonly TearPart[] = options.parts ?? [{ shape: options.shape, height: options.height, origin: options.origin, mask: options.mask }];
  const random = seeded(options.seed ?? hashText(String(room.random())));
  const plan = planFor(options, parts, random);
  const { cracks, sectors, pole } = plan;
  const object = new Group();
  const wander = WANDER[manner];
  const [wide, thin] = FIBRE[manner];
  const lines = Array.from({ length: MOST_CRACKS }, () => new Vector4(-9, 0, 0, 0));
  cracks.forEach((crack, i) => {
    const line = lines[i] as Vector4;
    line.y = crack.key;
    /* The strip to the right of a crack owns its left lip and the other way round. Ragged and clean strips take turns. */
    for (const sector of sectors) { const fibre = sector.layer === 0 ? wide : thin; if (sector.left === i) line.w = fibre; if (sector.right === i) line.z = fibre; }
  });
  const uniforms: Record<string, IUniform> = {
    ...room.shared, uCracks: { value: lines }, uSeed: { value: new Vector2(room.random() * 40, room.random() * 40) },
    uSheet: { value: printColour(options.paper ?? STOCK_TINT[options.stock ?? "black"], new Vector3()) }, uBack: { value: printColour(STOCK_TINT[options.back ?? "news"], new Vector3()) },
  };
  const black = (options.stock ?? "black") === "black" && !options.paper;
  const cuts = cutStrips(parts.map((part) => ({ shape: part.shape, height: part.height, origin: part.origin ?? [0.5, 1], at: part.at ?? [0, 0], depth: part.depth ?? 0, turn: part.turn ?? 0 })), pole, cracks, sectors, wander * SPARE * 0.6 + wide);
  const between = (strip: Strip): Sector => sectors.find((sector) => sector.left === strip.left && sector.right === strip.right) as Sector;
  if (manner === "peel") paced(sectors, (sector) => { const strip = cuts.flatMap((cut) => cut.strips).find((other) => between(other) === sector); return strip ? strip.last - strip.first : 0; });
  const sheets = cuts.map((cut, i): Sheet => {
    const mask: Texture | null = (parts[i] as TearPart).mask ?? null;
    const material = new ShaderMaterial({ uniforms: { ...uniforms, uMask: { value: mask }, uLook: { value: new Vector4(mask ? 1 : 0, black ? 1 : 0, wander, 0.6) }, uCover: { value: COVER } }, vertexShader: RIP_VERTEX, fragmentShader: RIP_FRAGMENT, side: DoubleSide });
    /* Without multisampling the ragged lips are blended, or they would end in steps. */
    material.transparent = room.hem !== null;
    material.alphaToCoverage = room.hem === null;
    const geometry = new BufferGeometry();
    const moving = (): BufferAttribute => { const attribute = new BufferAttribute(new Float32Array(cut.count * 3), 3); attribute.setUsage(DynamicDrawUsage); return attribute; };
    const [position, normal] = [moving(), moving()];
    geometry.setAttribute("position", position);
    geometry.setAttribute("normal", normal);
    geometry.setAttribute("uv", new BufferAttribute(cut.uv, 2));
    geometry.setAttribute("flatAt", new BufferAttribute(cut.flat, 2));
    geometry.setAttribute("crack", new BufferAttribute(cut.crack, 4));
    geometry.setAttribute("lips", new BufferAttribute(cut.lips, 2));
    geometry.boundingSphere = new Sphere(new Vector3(), 100);
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = true;
    if (material.transparent) mesh.renderOrder = ORDER.torn;
    const dark = new BufferGeometry();
    dark.setAttribute("position", position);
    dark.setIndex(new BufferAttribute(new Uint32Array(cut.count), 1).setUsage(DynamicDrawUsage));
    registerCaster(mesh, () => dark, room.sun.loose);
    object.add(mesh);
    return { mesh, cut, courses: cut.strips.map((strip) => courseOf(strip, manner, between(strip), random)), position, normal, dark };
  });
  const reach = cuts.reduce((most, cut) => Math.max(most, ...cut.strips.map((strip) => strip.far)), 0) + 0.2;
  const start = manner === "hit" ? 0 : cuts.reduce((least, cut) => Math.min(least, ...cut.strips.map((strip) => strip.near)), Infinity);
  const moment: Moment = { hinge: 0, radius: 1, most: 3, loose: -1 };
  let last = -1;
  let bits = manner === "hit" ? 0 : BITS.length;
  const litter = (amount: number): void => {
    const next = BITS[bits];
    if (!next || amount <= next.after) return;
    bits++;
    const { count, power, up: rise } = next;
    room.burst("scraps", point.set(pole[0], pole[1], (cuts[0]?.depth ?? 0) + 0.12).applyMatrix4(object.matrixWorld).clone(), { count, power, up: rise, spread: 0.8, aside: BESIDE, most: 0.36, tints: [options.paper ?? STOCK_TINT[options.stock ?? "black"]] });
  };

  const place = (sheet: Sheet, seconds: number, floor: readonly [number, number, number, number]): void => {
    const { cut, courses } = sheet;
    const [positions, normals] = [sheet.position.array as Float32Array, sheet.normal.array as Float32Array];
    const casting = sheet.dark.getIndex() as BufferAttribute;
    let shaded = 0;
    cut.strips.forEach((strip, index) => {
      const course = courses[index] as Course;
      momentOf(strip, course, manner, seconds, moment);
      const { wayX, wayY } = strip;
      const lift = strip.layer * LAYER;
      const loose = moment.loose > 0;
      if (loose) {
        const along = strip.middleX * wayX + strip.middleY * wayY;
        roll(along, moment);
        centre.set(pole[0] + strip.middleX + (bent.along - along) * wayX, pole[1] + strip.middleY + (bent.along - along) * wayY, bent.lift + cut.depth);
        const height = floor[0] * centre.x + floor[1] * centre.y + floor[2] * centre.z + floor[3];
        const lands = landingTime(course, up, Math.max(height - 0.04, 0.01), probe);
        /* Whatever flies highest falls a little faster, so everything lies still when the act is over. */
        const left = secondsInAll(manner) - 0.08 - (seconds - moment.loose);
        const time = Math.min(moment.loose * Math.max(1, lands / Math.max(left, 0.1)), lands);
        flown(course, up, time, offset);
        tumbled(course, strip, time, turn);
        const down = smooth((time - lands + 0.3) / 0.3);
        if (down > 0) turn.slerp(lying(strip, course, up, rest), down);
      }
      const high = floor[0] * (centre.x + offset.x) + floor[1] * (centre.y + offset.y) + floor[2] * (centre.z + offset.z) + floor[3];
      if (loose && moment.loose > SHADE.after && (strip.middleX + offset.x > SHADE.beside || high < SHADE.low)) for (let i = strip.start; i < strip.end; i++) casting.setX(shaded++, i);
      let lowest = Infinity;
      for (let i = strip.start; i < strip.end; i++) {
        const [x, y] = [(cut.flat[i * 2] as number) - pole[0], (cut.flat[i * 2 + 1] as number) - pole[1]];
        const along = x * wayX + y * wayY;
        roll(along, moment);
        const sine = Math.sin(bent.angle);
        point.set(pole[0] + x + (bent.along - along) * wayX, pole[1] + y + (bent.along - along) * wayY, bent.lift + lift + cut.depth);
        facing.set(wayX * sine, wayY * sine, Math.cos(bent.angle));
        if (loose) {
          point.sub(centre).applyQuaternion(turn).add(centre).add(offset);
          facing.applyQuaternion(turn);
          lowest = Math.min(lowest, floor[0] * point.x + floor[1] * point.y + floor[2] * point.z + floor[3]);
        }
        point.toArray(positions, i * 3);
        facing.toArray(normals, i * 3);
      }
      if (loose && lowest < 0.012) {
        const raise = 0.012 + index * 0.0015 - lowest;
        for (let i = strip.start; i < strip.end; i++) { positions[i * 3] = (positions[i * 3] as number) + up.x * raise; positions[i * 3 + 1] = (positions[i * 3 + 1] as number) + up.y * raise; positions[i * 3 + 2] = (positions[i * 3 + 2] as number) + up.z * raise; }
      }
    });
    casting.needsUpdate = true;
    sheet.dark.setDrawRange(0, shaded);
    sheet.position.needsUpdate = true;
    sheet.normal.needsUpdate = true;
  };

  const progress = (amount: number): void => {
    if (amount === last) return;
    last = amount;
    object.visible = amount < 1;
    if (!object.visible) { room.sun.touch(); return; }
    const seconds = secondsAt(manner, Math.max(amount, 0));
    cracks.forEach((crack, i) => { (lines[i] as Vector4).x = amount <= 0 ? start - 9 : crackFront(manner, seconds, crack.speed, start, reach); });
    object.updateWorldMatrix(true, false);
    litter(amount);
    const world = object.matrixWorld.elements;
    up.set(world[1], world[5], world[9]);
    const size = up.length() || 1;
    up.divideScalar(size);
    const floor = [world[1] / size, world[5] / size, world[9] / size, world[13] / size] as const;
    for (const sheet of sheets) {
      if (manner === "peel") {
        /* The crack runs a hand's breadth ahead of the two strips it parts. */
        for (const [index, strip] of sheet.cut.strips.entries()) {
          const { hinge } = momentOf(strip, sheet.courses[index] as Course, manner, seconds, moment);
          if (amount > 0 && hinge > strip.near) for (const crack of [strip.left, strip.right]) if (crack >= 0) { const line = lines[crack] as Vector4; line.x = Math.max(line.x, hinge + 0.12); }
        }
      }
      place(sheet, amount <= 0 ? 0 : seconds, floor);
    }
    room.sun.touch();
  };
  progress(0);
  return {
    object,
    progress,
    dispose() { object.removeFromParent(); for (const { mesh, dark } of sheets) { mesh.geometry.dispose(); dark.dispose(); mesh.material.dispose(); } room.sun.touch(); },
  };
}
