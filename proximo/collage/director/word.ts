import { Group, Quaternion, Vector3 } from "three";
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
  dispose(): void;
}

const RADIANS = Math.PI / 180;
const FLIGHT = 0.34;
/** Seconds from the first letter leaving to the last one lying still. */
export const wordSeconds = (text: string, gap: number): number => FLIGHT + Math.max(text.replaceAll(" ", "").length - 1, 0) * gap;
/** How far in front of the players the word hangs. */
const AHEAD = 2.2;

interface Slot { piece: Piece; home: Vector3; tilt: number; from: Vector3; spin: number; delay: number }

/** Lays the word across the lower part of a shot, in front of everybody, square to the camera. Two short words go on two lines on a phone. */
export function createWord(stage: StageContext, text: string, shot: Shot, variant: number, gap: number): Word {
  const { paper, motions, palette } = stage;
  const group = new Group();
  const facing = new Quaternion();
  const yaw = shot.yaw * RADIANS;
  const pitch = shot.pitch * RADIANS;
  group.rotation.order = "YXZ";
  group.rotation.set(-pitch, yaw, 0);
  facing.setFromEuler(group.rotation);
  const up = new Vector3(0, 1, 0).applyQuaternion(facing);
  const toward = new Vector3(0, 0, 1).applyQuaternion(facing);

  const narrow = shot.width < shot.height * 1.25;
  const lines = narrow && text.includes(" ") ? text.split(" ") : [text];
  /* In front of everybody things look bigger, so there is less room than at the place the shot is aimed at. */
  const closer = 1 - AHEAD / viewFor(shot, stage.rig.frame, { distance: 1, shiftX: 0, shiftY: 0 }).distance;
  const room = shot.width * closer * 0.9;
  const size = shot.height * closer * (lines.length > 1 ? 0.17 : 0.2);
  const entrance = ENTRANCES[variant % ENTRANCES.length] as Entrance;
  const middle = new Vector3(...shot.target).addScaledVector(up, -shot.height * (lines.length > 1 ? 0.27 : 0.3)).addScaledVector(toward, AHEAD);
  group.position.copy(middle);
  group.visible = false;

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
  const reach = (slot: Slot, index: number): void => {
    const side = index % 2 ? 1 : -1;
    if (entrance === "deal") slot.from.set(-shot.width * 0.9, slot.home.y - size, 1.2);
    else if (entrance === "drop") slot.from.set(slot.home.x, shot.height * 0.9, 0.5);
    else if (entrance === "stamp") slot.from.set(slot.home.x, slot.home.y, 5.5);
    else slot.from.set(slot.home.x + side * size * 1.4, slot.home.y - size * 0.9, 5);
  };
  slots.forEach(reach);
  /* Letters come from different magazines and have different widths, so the word is measured before it is made to fit. */
  const reachesTo = Math.max(...slots.map(({ piece, home }) => Math.abs(home.x) + piece.width * 0.55), 0.1);
  group.scale.setScalar(Math.min(1, room / 2 / reachesTo));
  stage.scene.add(group);

  let gone = false;
  const word: Word = {
    onLetter: null,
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
        slot.piece.object.position.y = slot.home.y - share * share * shot.height * 1.1;
        slot.piece.object.rotation.z = slot.tilt + share * slot.spin;
      }, { delay: index * 0.03, group: "word" }).done));
      word.dispose();
    },
    dispose() {
      if (gone) return;
      gone = true;
      for (const slot of slots) slot.piece.dispose();
      group.removeFromParent();
    },
  };
  return word;
}
