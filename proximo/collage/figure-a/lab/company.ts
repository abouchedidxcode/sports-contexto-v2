import { SRGBColorSpace, TextureLoader, type Texture } from "three";
import type { Assets, Bones, Look, MoveName, MoveOptions, Paint, PickView, Rig, Vec3 } from "../../contract";
import { createHeadBook, type Head } from "../../cast/heads";
import { cutFor, loadLooks } from "../../looks";
import { createMoves } from "../../moves";
import { costumeOf } from "../../set";

export interface Guest { look: Look; bones: Bones; paint: Paint; head: Head; stance: MoveName; finish: MoveName }

export const MOVES = createMoves();

/** Just enough of the stage's loader to read the photo heads. */
function assets(): Assets {
  const loader = new TextureLoader().setPath("/collage/");
  return {
    async texture(path, options): Promise<Texture | null> {
      const texture = await loader.loadAsync(path).catch(() => null);
      if (texture && options?.colour) texture.colorSpace = SRGBColorSpace;
      return texture;
    },
    async json<T>(path: string): Promise<T | null> { const answer = await fetch(`/collage/${path}`); return answer.ok ? ((await answer.json()) as T) : null; },
    release: () => undefined, progress: 1,
  };
}

/** People of the example set, dressed as their costume says, with their photo. */
export async function invite(ids: readonly string[]): Promise<Guest[]> {
  const heads = createHeadBook(assets());
  const looks = await loadLooks();
  await heads.ready;
  return Promise.all(ids.map(async (id) => {
    const costume = costumeOf(id);
    if (!costume) throw new Error(`nobody is called ${id}`);
    const facts = looks.of({ id, name: id, team: costume.team, group: "F" } as unknown as PickView);
    const look: Look = { ...facts, cut: cutFor(costume.season), gear: costume.gear };
    const head = await heads.take(id);
    return {
      look, head, bones: MOVES.bonesFor(look), stance: costume.stance, finish: costume.finish,
      paint: { skin: heads.skinOf(id), jersey: costume.jersey, trim: costume.trim, piping: costume.piping, code: costume.team },
    };
  }));
}

/** One held drawing of a move. */
export function hold(guest: Guest, name: MoveName, share: number | "beat", options: MoveOptions = {}, beat?: "slam" | "release" | "contact" | "leave" | "land", shift = 0): { rig: Rig; travel: Vec3 } {
  const move = MOVES.move(name, { hand: guest.look.hand, ...options });
  const step = share === "beat" ? (move.beats[beat ?? "release"] ?? Math.round(move.steps * 0.6)) + shift : Math.round(share * (move.steps - 1));
  return { rig: move.pose(step, guest.bones), travel: move.travel(step, guest.bones) };
}
