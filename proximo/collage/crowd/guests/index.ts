import type { CrowdMood } from "../../contract";
import { VIEW } from "../acts";
import { FOLK_WIDE } from "../folk";
import type { Hall } from "../mind";
import { TABLE } from "../print/sheet";
import { BODY_SKIN, skinLight, type GuestEntry } from "../print/table";
import { LOOSE, TRAIL, type Act, type Moment, type Self } from "./moment";
import { ROLES } from "./roles";

/**
 * Where a guest stands, how large, and which colour of the round their thing, their hat and whatever leaves the hand take: 1 and 2 are the spot colours, 3 is cream.
 * `wide` is how far the thing reaches to the right.
 */
interface Place { readonly name: string; readonly x: number; readonly z: number; readonly size: number; readonly thing: number; readonly hat: number; readonly loose: number; readonly wide?: number }

/** One round, one place, one person who is only there. Beside the hoop, where the stands leave a gap on a phone and on a desk alike. */
const PLACES: readonly (readonly Place[])[] = [
  [{ name: "spinner", x: 1.95, z: -3.3, size: 1, thing: 1, hat: 1, loose: 1 }],
  [{ name: "boombox", x: 1.85, z: -3.3, size: 1.1, thing: 2, hat: 0, loose: 2, wide: 0.9 }],
  [{ name: "trumpet", x: 1.98, z: -3.3, size: 1.04, thing: 1, hat: 2, loose: 1 }],
  [{ name: "popcorn", x: 1.92, z: -3.3, size: 1.1, thing: 1, hat: 2, loose: 3 }],
  [{ name: "straw", x: 1.95, z: -3.3, size: 1.06, thing: 1, hat: 2, loose: 1 }],
  [{ name: "sparkler", x: 1.98, z: -3.3, size: 1.08, thing: 1, hat: 0, loose: 1 }],
  [{ name: "pressToo", x: -1.9, z: -3.25, size: 1.12, thing: 2, hat: 0, loose: 3 }, { name: "press", x: 1.9, z: -3.25, size: 1.12, thing: 2, hat: 0, loose: 3 }],
];
/** Brighter than anybody on the benches and in smaller dots, a print of its own. */
const [LIGHT, DOTS] = [1.02, 0.72];
/** How brightly the lamp finds them at rest and at a roar, and things that fly always. */
const GLOW = { rest: 0.35, roar: 1.3, loose: 1.1 } as const;
/** Half a guest, for everybody who would sit right behind one. */
const HALF = 0.46;
/** Legs, body, and everything that can leave the hand. */
const PICTURES = 2 + LOOSE;
const CARD = 12;
const FPS = 12;
const FLASH_GAP = 0.55;
/** As in the stands: worth less than the first and more than the second it was a ball off the rim. */
const [BASKET, RIM, NEARLY] = [0.97, 0.85, 0.65];

type What = "idle" | "wait" | "cheer" | "sigh";
interface Guest { readonly place: Place; readonly self: Self; act: What; next: What; nextPower: number; began: number; ends: number; nextAt: number; glow: number }

/** The few people beside the hoop who have something only this place has. */
export interface Guests {
  readonly count: number;
  /** Rows for the folk table, and which pictures are printed on one piece of paper. */
  readonly table: Float32Array;
  readonly paper: Uint8Array;
  seat(round: number): void;
  mood(mood: CrowdMood, power: number, now: number): void;
  poke(x: number, y: number, now: number): void;
  step(hall: Hall, level: number, lay: (slot: number, card: Float32Array) => void): void;
}

const placesOf = (round: number): readonly Place[] => PLACES[(Math.max(1, Math.round(round)) - 1) % PLACES.length] ?? [];
/** From where to where along the stands the low rows stay free, so a guest stands out against black paper. */
export const keptFree = (round: number): readonly (readonly [from: number, to: number])[] => placesOf(round).map(({ x, size, wide = HALF }) => [x - HALF * size, x + wide * size]);
const entryOf = (name: string): GuestEntry | undefined => TABLE.guests.find((guest) => guest.name === name);

export function createGuests(random: () => number): Guests {
  let [people, table, paper, hall]: [Guest[], Float32Array, Uint8Array, Hall | null] = [[], new Float32Array(0), new Uint8Array(0), null];
  const moment: Moment = { pose: "ease", view: VIEW.own, lift: 0, air: 0, tilt: 0, nod: 0, loose: Array.from({ length: LOOSE }, () => ({ cell: -1, x: 0, y: 0, tilt: 0 })) };
  const card = new Float32Array(CARD);

  const flash = (): boolean => {
    if (!hall || hall.calm || hall.now - hall.flashedAt < FLASH_GAP) return false;
    hall.flashedAt = hall.now;
    return true;
  };
  const actOf = (guest: Guest): Act | undefined => ROLES[guest.place.name]?.[guest.act];
  const begin = (guest: Guest, what: What, power: number, now: number): void => {
    guest.act = what;
    guest.began = now;
    guest.self.luck = random();
    guest.self.power = power;
    guest.ends = now + (actOf(guest)?.length(guest.self) ?? 60) / FPS;
  };
  const plan = (guest: Guest, what: What, power: number, at: number): void => { guest.next = what; guest.nextPower = power; guest.nextAt = at; };

  /** One picture on the sheet, placed in units of the guest's own size. */
  const put = (lay: (slot: number, card: Float32Array) => void, slot: number, glow: number, cell: number, face: number, over: number, x: number, y: number, tilt: number, nod: number, neckX: number, neckY: number, size: number): void => {
    card[0] = cell; card[1] = face; card[2] = over; card[3] = y * size;
    card[4] = tilt; card[5] = glow; card[6] = 0; card[7] = nod;
    card[8] = neckX; card[9] = neckY; card[10] = x * size; card[11] = 0;
    lay(slot, card);
  };

  return {
    get count() { return people.length * PICTURES; },
    get table() { return table; },
    get paper() { return paper; },
    seat(round) {
      people = placesOf(round).flatMap((place): Guest[] => {
        const entry = entryOf(place.name);
        return entry ? [{ place, self: { entry, luck: random(), power: 0, calm: false, trail: new Float32Array(TRAIL), flash }, act: "idle", next: "idle", nextPower: 0, began: 0, ends: 0, nextAt: Infinity, glow: GLOW.rest }] : [];
      });
      [table, paper] = [new Float32Array(people.length * PICTURES * FOLK_WIDE * 4), new Uint8Array(people.length * PICTURES)];
      people.forEach(({ place, self: { entry } }, i) => {
        const [skin, height] = [skinLight(entry.skin) / BODY_SKIN, (-entry.sole / 1000) * place.size];
        for (let j = 0; j < PICTURES; j++) {
          table.set([place.x, 0, place.z, 0, 0, 1, 0, place.size, 1, j < 2 ? place.thing : place.loose, place.hat, skin, LIGHT, DOTS, 0, height], (i * PICTURES + j) * FOLK_WIDE * 4);
          paper[i * PICTURES + j] = i * PICTURES + Math.max(1, j);
        }
      });
    },
    mood(mood, power, now) {
      for (const guest of people) {
        const at = now + 0.06 + random() * 0.16;
        if (mood === "jump") plan(guest, power >= RIM && power < BASKET ? "sigh" : "cheer", power, at);
        else if (mood === "lean" && power >= NEARLY && random() < power * 0.6) plan(guest, "sigh", power, at + 0.1);
        else if (mood === "murmur") { if (guest.act === "wait") plan(guest, "idle", 0, at + random()); } else plan(guest, "wait", power, at);
      }
    },
    poke(x, y, now) {
      for (const guest of people) if (Math.abs(guest.place.x - x) < 0.8 && y < 2.6) plan(guest, "cheer", 0.35, now + 0.03);
    },
    step(heard, level, lay) {
      hall = heard;
      const { now, calm, closing } = heard;
      for (let i = 0; i < people.length; i++) {
        const guest = people[i] as Guest;
        const { self, place } = guest;
        self.calm = calm;
        if (guest.nextAt <= now) {
          /* Whoever is in the middle of it does not start all over when it is announced again. */
          if (!(guest.next === "cheer" && guest.act === "cheer" && now - guest.began < 1.2)) begin(guest, guest.next, guest.nextPower, now);
          guest.nextAt = Infinity;
        } else if (guest.ends <= now) begin(guest, level > 0.5 || closing > 0 ? "wait" : "idle", level, now);
        else if (guest.act === "idle" && (level > 0.6 || closing > 0)) begin(guest, "wait", level, now);
        actOf(guest)?.show(moment, self, Math.max(0, Math.floor((now - guest.began) * FPS + 0.01)));
        if (calm) moment.air = 0;
        guest.glow = guest.act === "cheer" ? Math.min(GLOW.roar, guest.glow + 0.35) : Math.max(GLOW.rest, guest.glow - 0.06);
        const { entry } = self;
        const pose = entry.poses[moment.pose] ?? entry.poses.ease;
        if (!pose) continue;
        const [cell, neckX, neckY, over, view] = pose;
        const up = moment.air > 0.04;
        put(lay, i * PICTURES, guest.glow, entry.legs[up ? 1 : 0], -1, 0, 0, moment.air, 0, 0, 0, 0, place.size);
        put(lay, i * PICTURES + 1, guest.glow, cell, entry.views[moment.view === VIEW.own ? view : moment.view] ?? -1, over, 0, moment.lift + moment.air, moment.tilt, moment.nod, neckX / 1000, neckY / 1000, place.size);
        for (let j = 0; j < LOOSE; j++) { const thing = moment.loose[j]; if (thing) put(lay, i * PICTURES + 2 + j, GLOW.loose, thing.cell, -1, 0, thing.x, thing.y, thing.tilt, 0, 0, 0, place.size); }
      }
    },
  };
}
