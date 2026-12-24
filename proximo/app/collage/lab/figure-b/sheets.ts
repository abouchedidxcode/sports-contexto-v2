import { createFigureFactory } from "@/collage/figure-b";
import { COSTUMES } from "@/collage/set/costumes";
import { skinFor } from "@/collage/cast/skin";
import { TUNING } from "@/collage/cast/tuning";
import { createMoves, girthOf, mannerOf } from "@/collage/moves";
import type { Bones, MoveName, Rig } from "@/collage/contract/figure";
import { Proof, extent } from "./proof";
import { model } from "./models";
import { benchmark } from "./bench";
import { checks, checkCut } from "./checks";
import { windmill, stripSteps } from "./windmill";
import { hook } from "./keyframes";
import { portrait } from "./portrait";
import { guideHand, turnPalm, viewpoint } from "./angle";

const sizes: Record<string, readonly [number, number]> = {
  roster: [2352, 3108],
  finishes: [2352, 3108],
  seven: [2800, 1400],
  "seven-news": [2800, 1400],
  action: [2800, 1800],
  strip: [3200, 700],
  phone: [1170, 2532],
  single: [1300, 1550],
  checks: [32, 32],
  cost: [32, 32],
};
const moves = createMoves();
const choices: Partial<Record<MoveName, readonly [step: number, yaw: number]>> = {
  dunk: [14, -24],
  hook: [11, -8],
  jumper: [13, 13],
  windmill: [14, -6],
  tomahawk: [17, -8],
  block: [10, -19],
  slam: [13, 17],
};

function action(name: MoveName, bones: Bones, strip: number | null): { rig: Rig; rise: number } {
  const { like, still } = mannerOf(name);
  const [step, angle] = choices[like] ?? [0, 0];
  if (like === "hook") return { rig: hook(bones, angle), rise: 0 };
  const move = like === "windmill" ? windmill : moves.move(name, { seed: 0.43 });
  const at = strip === null ? (like === "jumper" ? move.beats.release! + 1 : step || still) : stripSteps[strip]!;
  const rig = viewpoint(move.pose(at, bones), angle);
  if (like === "jumper") guideHand(rig);
  if (like === "tomahawk") turnPalm(rig, 2.02);
  if (like === "block") turnPalm(rig, -1.95);
  return { rig, rise: move.travel(at, bones)[1] };
}

/** The example order lives only in the local Node capture script.
 * The development route defaults to a single portrait of a named player. */
export async function sheet(canvas: HTMLCanvasElement, name: string, ids: readonly string[]): Promise<void> {
  const proof = new Proof();
  const factory = createFigureFactory({ renderer: proof.renderer, quality: "high", random: () => 0.5 });
  const ctx = canvas.getContext("2d")!;
  [canvas.width, canvas.height] = sizes[name] ?? sizes.single!;
  ctx.fillStyle = "#1b1917";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  try {
    await factory.ready;
    if (name === "checks") {
      const head = await proof.heads.take("michael-jordan");
      canvas.dataset.checks = JSON.stringify(await checks(proof.renderer, factory, head));
      proof.heads.drop("michael-jordan");
    } else if (name === "cost") {
      const { look, paint } = await model("michael-jordan");
      const head = await proof.heads.take(look.id);
      paint.skin = skinFor(head.skin, "colour");
      const bones = moves.bonesFor(look);
      if (head.photo) girthOf(bones).neck = head.neck * 0.5 * TUNING.neckWide;
      const move = moves.move("dunk", { seed: 0.43 });
      const source = Array.from({ length: move.steps }, (_, i) => move.pose(i, bones));
      canvas.dataset.cost = JSON.stringify(benchmark(proof.renderer, factory, look, paint, source, head));
      proof.heads.drop(look.id);
    } else {
      const strip = name === "strip",
        phone = name === "phone",
        line = name.startsWith("seven");
      const news = name === "seven-news" || phone;
      const survey = name === "roster" || name === "finishes";
      const total = strip ? 16 : survey ? COSTUMES.length : ids.length;
      const seen: string[] = [],
        scales: number[] = [];
      const studies = await Promise.all(
        Array.from({ length: total }, async (_, i) => {
          const id = survey ? COSTUMES[i]!.id : ids[strip ? 0 : i]!;
          const [{ look, paint, costume }, head] = await Promise.all([model(id), proof.heads.take(id)]);
          if (head.photo) seen[i] = id;
          paint.skin = skinFor(head.skin, news || head.grey ? "news" : "colour");
          const bones = moves.bonesFor(look);
          if (head.photo) girthOf(bones).neck = head.neck * 0.5 * TUNING.neckWide;
          const finish = name === "finishes";
          const study = (): Rig => {
            const move = moves.move(finish ? costume.finish : costume.stance, { hand: look.hand, seed: i / total });
            return move.pose(finish ? mannerOf(costume.finish).still : 0, bones);
          };
          const { rig, rise } =
            survey || name === "single"
              ? { rig: study(), rise: 0 }
              : strip || name === "action"
                ? action(costume.finish, bones, strip ? i : null)
                : { rig: portrait(i, bones), rise: 0 };
          const figure = factory.figure(look, bones, paint, strip || phone || survey ? "court" : "hero");
          const picture = figure.print(rig);
          if (canvas.dataset.audit) {
            const drew = checkCut(proof.renderer, picture);
            canvas.dataset.ink = String(Number(canvas.dataset.ink ?? 0) + drew);
          }
          const box = extent(picture, rig, head);
          return { id, head, rig, rise, figure, picture, box };
        }),
      );
      const sum = studies.reduce((w, s) => w + s.box.x1 - s.box.x0, 0);
      const top = Math.max(...studies.map((s) => s.box.y1 + s.rise));
      const span = canvas.width;
      const common = Math.min((span - 36) / sum, (canvas.height - 87) / top);
      let start = (span - sum * common) / 2;
      for (const [i, { box, head, rig, figure, picture, id, rise }] of studies.entries()) {
        const { x0, x1, y0, y1 } = box;
        const count = survey ? 6 : phone ? 2 : name === "action" ? 4 : 1;
        const rows = survey ? 6 : phone ? 4 : name === "action" ? 2 : 1;
        const cell = span / count,
          height = canvas.height / rows;
        const fit = Math.min((cell - 18) / (x1 - x0), (height - 42) / (y1 - y0));
        let scale = survey ? Math.min(157, fit) : phone ? Math.min(160, fit) : fit;
        let x = ((i % count) + 0.5) * cell - (x0 + x1) * scale * 0.5;
        let y = (Math.floor(i / count) + 0.5) * height + (y1 + y0) * scale * 0.5;
        if (i >= 4 && name === "action") x += cell / 2;
        if (i === 6 && phone) x += cell / 2;
        if (line || strip) {
          scale = common;
          x = start - x0 * scale;
          y = (canvas.height + top * scale) * 0.5 - rise * scale;
          start += (x1 - x0) * scale;
        }
        scales.push(+scale.toFixed(2));
        const mono = head.grey;
        proof.draw(ctx, picture, rig, head, x, y, scale, news || mono);
        proof.heads.drop(id);
        figure.dispose();
      }
      canvas.dataset.photos = seen.filter(Boolean).join(",");
      canvas.dataset.scale = [...new Set(scales)].join(",");
    }
  } finally {
    factory.dispose();
    proof.dispose();
  }
  canvas.dataset.ready = "yes";
}
