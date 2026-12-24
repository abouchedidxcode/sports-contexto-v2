import { CircleGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, type BufferGeometry } from "three";
import { HEAD_HEIGHT, MYSTERY_Z, RIM_HEIGHT, type Bones, type Joint, type Look, type Move, type MoveName, type PickView, type Rig, type StageContext, type Vec3 } from "../../contract";
import { readLooks } from "../../looks";
import { costumeOf } from "../../set/costumes";
import { marksOf, type Finish, type Marks } from "../path";

const LIMBS: readonly (readonly [from: Joint, to: Joint, width: number])[] = [
  ["hips", "waist", 0.34], ["waist", "chest", 0.4], ["chest", "neck", 0.36], ["neck", "head", 0.14], ["shoulderL", "shoulderR", 0.16], ["hipL", "hipR", 0.24],
  ["shoulderL", "elbowL", 0.13], ["elbowL", "wristL", 0.1], ["shoulderR", "elbowR", 0.13], ["elbowR", "wristR", 0.1],
  ["hipL", "kneeL", 0.19], ["kneeL", "ankleL", 0.13], ["ankleL", "toeL", 0.1], ["hipR", "kneeR", 0.19], ["kneeR", "ankleR", 0.13], ["ankleR", "toeR", 0.1],
];
const BALL = 0.23;
const STEPS = 12;

/**
 * A paper doll of plain strips that does the real moves with the real bones of a player. The director stages finishes with it, so every camera
 * knows how high somebody jumps and when the ball goes in, whatever the real actors look like today.
 */
export interface Doll {
  readonly root: Group;
  readonly feet: Vector3;
  /** 0 to 1, how heavy for their height. */
  readonly weight: number;
  readonly finish: Finish;
  readonly marks: Marks;
  readonly after: Move;
  /** `from` is where the move begins, seen from the place of the player. */
  show(move: Move, step: number, from?: Vec3): void;
  dispose(): void;
}

let looks: ReturnType<typeof readLooks> | null = null;
/** Reads the real heights and weights once. Without them everybody has the average body of their position. */
export async function learnLooks(stage: StageContext): Promise<void> { looks ??= readLooks(await stage.assets.json("looks.json")); }

const lookOf = (pick: PickView): Look => (looks ?? readLooks([])).of(pick);
const heightWith = ({ body, head }: Bones): number => body + head * 0.78;
/** From the floor to the hair. */
export const heightOf = ({ moves }: StageContext, pick: PickView): number => heightWith(moves.bonesFor(lookOf(pick)));

const spot = new Vector3(0, 0, MYSTERY_Z);
const HERE: Vec3 = [0, 0, 0];

export function createDoll(stage: StageContext, pick: PickView, tint: string): Doll {
  const { moves } = stage;
  const look = lookOf(pick);
  const bones = moves.bonesFor(look);
  const { finish: finishName, after: afterName } = costumeOf(pick.id) ?? { finish: "dunk" as MoveName, after: "fist" as MoveName };
  const options = { hand: look.hand, rim: [-spot.x, RIM_HEIGHT - spot.y, -spot.z] as const, seed: 0.37 };
  const finish: Finish = { move: moves.move(finishName, options), bones, place: spot };
  const after = moves.move(afterName, options);
  const root = new Group();
  const feet = spot.clone();
  const strip = new PlaneGeometry(1, 1);
  const round = new CircleGeometry(0.5, 24);
  const paint = (colour: string): MeshBasicMaterial => new MeshBasicMaterial({ color: new Color(colour), side: DoubleSide });
  const [cloth, skin, orange] = [paint(tint), paint("#9a6b4b"), paint("#e8762b")];
  const sheet = (geometry: BufferGeometry, material: MeshBasicMaterial): Mesh => { const mesh = new Mesh(geometry, material); root.add(mesh); return mesh; };
  const limbs = LIMBS.map((limb, i) => sheet(strip, i < 6 ? cloth : skin));
  const [head, orb] = [sheet(round, skin), sheet(round, orange)];
  const [one, two] = [new Vector3(), new Vector3()];
  let rig: Rig | undefined;

  const show = (move: Move, step: number, [fromX, fromY, fromZ]: Vec3 = HERE): void => {
    const at = Math.min(Math.max(step, 0), move.steps - 0.001);
    rig = move.pose(at, bones, rig);
    const [x, y, z] = move.travel(at, bones);
    feet.set(spot.x + fromX + x, spot.y + fromY + y, spot.z + fromZ + z);
    root.position.copy(feet);
    const pose = rig;
    LIMBS.forEach(([from, to, wide], i) => {
      const mesh = limbs[i] as Mesh;
      one.set(...pose.at[from]);
      two.set(...pose.at[to]);
      mesh.position.lerpVectors(one, two, 0.5);
      mesh.rotation.z = Math.atan2(two.y - one.y, two.x - one.x) - Math.PI / 2;
      mesh.scale.set(wide * (0.8 + bones.mass * 0.5), Math.max(Math.hypot(two.x - one.x, two.y - one.y), 0.08), 1);
    });
    one.set(...pose.at.head);
    head.position.set(one.x, one.y + HEAD_HEIGHT * 0.42, one.z + 0.06);
    head.scale.set(HEAD_HEIGHT * 0.78, HEAD_HEIGHT, 1);
    orb.visible = pose.ball !== null;
    if (pose.ball) { orb.position.set(...pose.ball.at); orb.scale.setScalar(BALL * 2); }
  };
  show(finish.move, 0);
  return {
    root, feet, finish, marks: marksOf(finish), after, show, weight: bones.mass,
    dispose() { root.removeFromParent(); strip.dispose(); round.dispose(); for (const material of [cloth, skin, orange]) material.dispose(); },
  };
}

/** Seconds into a move for a step of it. */
export const secondsAt = (step: number): number => step / STEPS;
