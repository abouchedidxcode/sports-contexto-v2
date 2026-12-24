import { Group, Vector3 } from "three";
import type { Piece, Shot, StageContext } from "../contract";
import { mix, slap } from "../engine/ease";
import { viewFor } from "../engine/framing";
import { randomOf } from "../engine/random";

/** How the letters come in. Each solve in a chain uses the next one, so the seventh does not look like the first. */
type Entrance = "slam" | "deal" | "stamp" | "drop";
const ENTRANCES: readonly Entrance[] = ["slam", "deal", "stamp", "drop"];

export interface Word {
  /** One call per letter, on the frame it hits the paper. */
  onLetter: ((index: number, last: boolean) => void) | null;
  /** Throws the letters in, one after another. Resolves when the last one lies still. */
  throwIn(): Promise<void>;
  /** They fall off the page. */
  letGo(): Promise<void>;
  /** Once a frame: the lens may still be changing, the letters keep their size in the picture. */
  follow(): void;
  dispose(): void;
}

const RADIANS = Math.PI / 180;
const FLIGHT = 0.34;
/** Seconds from the first letter leaving to the last one lying still. */
export const wordSeconds = (text: string, gap: number): number => FLIGHT + Math.max(text.replaceAll(" ", "").length - 1, 0) * gap;
/** How far from the lens to the players the word hangs, as a share of the way. Close enough that a camera near the floor never pushes it into the court. */
const AHEAD = 0.34;

interface Slot { piece: Piece; home: Vector3; tilt: number; from: Vector3; spin: number; delay: number }

/**
 * Lays the word across the lower part of a shot, in front of everybody. It is stuck to the picture and not to the court, so every letter is whole from
 * the frame it lands, wherever the camera is on its way to. Two short words go on two lines on a phone.
 */
export function createWord(stage: StageContext, text: string, shot: Shot, variant: number, gap: number): Word {
  const { paper, motions, palette, rig } = stage;
  const { distance } = viewFor(shot, rig.frame, { distance: 1, shiftX: 0, shiftY: 0 });
  const [width, height] = [shot.width * AHEAD, shot.height * AHEAD];
  const narrow = shot.width < shot.height * 1.25;
  const lines = narrow && text.includes(" ") ? text.split(" ") : [text];
  const room = width * 0.92;
  const size = height * (lines.length > 1 ? 0.15 : 0.2);
  const entrance = ENTRANCES[variant % ENTRANCES.length] as Entrance;
  const group = new Group();
  group.position.set(0, -height * (lines.length > 1 ? 0.29 : 0.31), -distance * AHEAD);
  group.visible = false;
  const sheet = new Group();
  sheet.add(group);
  const follow = (): void => { const zoom = Math.tan((rig.shot.lens * RADIANS) / 2) / Math.tan((shot.lens * RADIANS) / 2); sheet.scale.set(zoom, zoom, 1); };

  const slots: Slot[] = [];
  lines.forEach((line, row) => {
    const { object, letters } = paper.letters(line, { size, palette });
    group.add(object);
    object.position.set(0, ((lines.length - 1) / 2 - row) * size * 1.02, row * 0.05);
    for (const piece of letters) {
      const index = slots.length;
      const lean = (randomOf(`${text}${index}`, variant) - 0.5) * 0.34;
      const home = piece.object.position.clone();
      home.y += (randomOf(`${text}${index}`, variant + 7) - 0.5) * size * 0.16;
      slots.push({ piece, home, tilt: piece.object.rotation.z + lean, from: new Vector3(), spin: (index % 2 ? -1 : 1) * (0.5 + randomOf(text, index) * 0.9), delay: index * gap });
    }
  });
  /* They come out of the hands of whoever is looking. */
  const close = distance * AHEAD * 0.7;
  const reach = (slot: Slot, index: number): void => {
    const side = index % 2 ? 1 : -1;
    if (entrance === "deal") slot.from.set(-width * 0.9, slot.home.y - size, 1.2);
    else if (entrance === "drop") slot.from.set(slot.home.x, height * 0.9, 0.5);
    else if (entrance === "stamp") slot.from.set(slot.home.x, slot.home.y, close);
    else slot.from.set(slot.home.x + side * size * 1.4, slot.home.y - size * 0.9, close);
  };
  slots.forEach(reach);
  /* Letters come from different magazines and have different widths, so the word is measured before it is made to fit. */
  const reachesTo = Math.max(...slots.map(({ piece, home }) => Math.abs(home.x) + piece.width * 0.55), 0.1);
  group.scale.setScalar(Math.min(1, room / 2 / reachesTo));
  follow();
  rig.camera.add(sheet);

  let gone = false;
  const word: Word = {
    onLetter: null,
    follow,
    async throwIn() {
      group.visible = true;
      for (const slot of slots) slot.piece.object.visible = false;
      await Promise.all(slots.map((slot, index) => {
        let hit = false;
        const { object } = slot.piece;
        return motions.run(FLIGHT, (share) => {
          if (gone) return;
          object.visible = true;
          /* `share` arrives eased by `slap`: 1 is the paper, a little more is pressed into it. */
          object.position.lerpVectors(slot.from, slot.home, Math.min(share, 1));
          object.position.z = mix(slot.from.z, slot.home.z, share);
          object.rotation.z = slot.tilt + (1 - Math.min(share, 1)) * slot.spin;
          const grow = 1 + Math.max(0, 1 - share) * 0.5 - Math.max(0, share - 1) * 0.9;
          object.scale.setScalar(grow);
          if (!hit && share >= 0.999) { hit = true; word.onLetter?.(index, index === slots.length - 1); }
        }, { ease: slap, delay: slot.delay, group: "word" }).done;
      }));
    },
    async letGo() {
      await Promise.all(slots.map((slot, index) => motions.run(0.5, (share) => {
        if (gone) return;
        slot.piece.object.position.y = slot.home.y - share * share * height * 1.1;
        slot.piece.object.rotation.z = slot.tilt + share * slot.spin;
      }, { delay: index * 0.03, group: "word" }).done));
      word.dispose();
    },
    dispose() {
      if (gone) return;
      gone = true;
      for (const slot of slots) slot.piece.dispose();
      sheet.removeFromParent();
    },
  };
  return word;
}
