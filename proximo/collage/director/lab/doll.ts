import { CircleGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, type BufferGeometry } from "three";
import { HEAD_HEIGHT, MYSTERY_Z, RIM_HEIGHT, type Joint, type Look, type Move, type MoveName, type PickView, type Rig, type StageContext } from "../../contract";
import { readLooks } from "../../looks";
import { costumeOf } from "../../set/costumes";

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
  readonly ball: Vector3;
  readonly tall: number;
  /** 0 to 1, how heavy for their height. */
  readonly weight: number;
  readonly finish: Move;
  readonly after: Move;
  /** The step on which the points are made: the slam, the block, or the ball falling through the net. */
  readonly scores: number;
  show(move: Move, step: number): void;
  dispose(): void;
}

let looks: ReturnType<typeof readLooks> | null = null;
/** Reads the real heights and weights once. Without them everybody has the average body of their position. */
export async function learnLooks(stage: StageContext): Promise<void> { looks ??= readLooks(await stage.assets.json("looks.json")); }

const spot = new Vector3(0, 0, MYSTERY_Z);

export function createDoll(stage: StageContext, pick: PickView, tint: string): Doll {
  const { moves } = stage;
  const look: Look = (looks ?? readLooks([])).of(pick);
  const bones = moves.bonesFor(look);
  const { finish: finishName, after: afterName } = costumeOf(pick.id) ?? { finish: "dunk" as MoveName, after: "fist" as MoveName };
  const options = { hand: look.hand, rim: [-spot.x, RIM_HEIGHT - spot.y, -spot.z] as const, seed: 0.37 };
  const [finish, after] = [moves.move(finishName, options), moves.move(afterName, options)];
  const root = new Group();
  const feet = spot.clone();
  const ball = new Vector3(0, -9, 0);
  const strip = new PlaneGeometry(1, 1);
  const round = new CircleGeometry(0.5, 24);
  const paint = (colour: string): MeshBasicMaterial => new MeshBasicMaterial({ color: new Color(colour), side: DoubleSide });
  const [cloth, skin, orange] = [paint(tint), paint("#9a6b4b"), paint("#e8762b")];
  const sheet = (geometry: BufferGeometry, material: MeshBasicMaterial): Mesh => { const mesh = new Mesh(geometry, material); root.add(mesh); return mesh; };
  const limbs = LIMBS.map((limb, i) => sheet(strip, i < 6 ? cloth : skin));
  const [head, orb] = [sheet(round, skin), sheet(round, orange)];
  const [one, two] = [new Vector3(), new Vector3()];
  let rig: Rig | undefined;

  const show = (move: Move, step: number): void => {
    const at = Math.min(Math.max(step, 0), move.steps - 0.001);
    rig = move.pose(at, bones, rig);
    const [x, y, z] = move.travel(at, bones);
    feet.set(spot.x + x, spot.y + y, spot.z + z);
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
    if (pose.ball) { orb.position.set(...pose.ball.at); orb.scale.setScalar(BALL * 2); ball.set(...pose.ball.at).add(feet); } else ball.set(0, -9, 0);
  };
  const scoring = (): number => {
    const { slam, contact, release } = finish.beats;
    if (slam !== undefined || contact !== undefined || release === undefined) return slam ?? contact ?? finish.steps - 8;
    /* A shot goes in when the ball comes down through the rim. */
    let last = Infinity;
    for (let step = release; step < finish.steps; step += 0.5) { show(finish, step); if (last >= RIM_HEIGHT && ball.y < RIM_HEIGHT) return step; last = ball.y; }
    return finish.steps - 4;
  };
  const scores = scoring();
  show(finish, 0);
  return {
    root, feet, ball, finish, after, scores, show, weight: bones.mass, tall: bones.body + bones.head * 0.78,
    dispose() { root.removeFromParent(); strip.dispose(); round.dispose(); for (const material of [cloth, skin, orange]) material.dispose(); },
  };
}

/** Seconds into a move for a step of it. */
export const secondsAt = (step: number): number => step / STEPS;
