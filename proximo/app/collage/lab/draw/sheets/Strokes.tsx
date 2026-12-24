"use client";
import { useEffect, useRef } from "react";
import { arrow, circled, cross, crossOut, drawInk, freehand, inkReel, loadPixels, printInk, scribble, speedLines, stamp, tick, underline, zigzag } from "@/collage/draw";
import type { InkDrawing, InkLook, InkReel } from "@/collage/draw";
import type { Palette } from "@/collage/contract/palettes";
import { Bench } from "../Bench";
import type { Paint } from "../Bench";
import { fillWith, tableOf } from "./tools";

/** Every stroke draws itself, over and over. */
function Live({ palette }: { palette: Palette }): React.ReactElement {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    let gone = false;
    const box = host.current;
    void loadPixels(["core"], []).then((store) => {
      if (gone || !box) return;
      const jobs: [InkDrawing, InkLook, number, number][] = [
        [circled(150, 64, { seed: 4 }), { colour: palette.spot2 }, 16, 14],
        [zigzag(120, 66, { seed: 8 }), { colour: palette.spot1, dense: 0.88 }, 200, 14],
        [underline(150, { seed: 3 }), {}, 16, 104],
        [arrow([0, 60], [96, 8], { seed: 2 }), {}, 206, 96],
      ];
      const reels = jobs.map(([drawing, look, x, y]): { reel: InkReel; seconds: number } => {
        const picture = printInk(drawing, look, 2, store);
        const reel = inkReel(picture);
        Object.assign(reel.canvas.style, { position: "absolute", left: `${x + picture.x}px`, top: `${y + picture.y}px`, width: `${picture.width / 2}px` });
        box.append(reel.canvas);
        return { reel, seconds: drawing.seconds };
      });
      const run = (now: number): void => {
        for (const { reel, seconds } of reels) reel.show(Math.min(1, ((now / 1000) % (seconds + 1)) / seconds));
        frame = requestAnimationFrame(run);
      };
      frame = requestAnimationFrame(run);
    });
    return () => { gone = true; cancelAnimationFrame(frame); box?.replaceChildren(); };
  }, [palette]);
  return <div ref={host} style={{ position: "relative", width: 390, height: 180, background: "#f4e9d0" }} />;
}

/** Marker, brush and pen on paper and on black, at life size and enlarged. */
export function Strokes({ palette }: { palette: Palette }): React.ReactElement {
  const { spot1, spot2, cream } = palette;
  const scene: Paint = (context, store, scale) => {
    fillWith(context, store, { stock: "black", wear: 0.9, seed: 12 });
    const draw = (x: number, y: number, drawing: InkDrawing, look: InkLook = {}): void => {
      context.save();
      context.translate(x, y);
      stamp(context, printInk(drawing, look, scale, store));
      context.restore();
    };
    tableOf(context, store, scale).sheet(10, 10, 0, { width: 370, height: 196, seed: "ink", edges: { bottom: "torn" } }, { wear: 0.4 });
    draw(28, 26, circled(118, 50, { seed: 3 }), { colour: spot2 });
    draw(170, 34, underline(124, { seed: 5 }));
    draw(170, 56, underline(124, { seed: 6, nib: "brush", width: 10 }), { colour: spot1 });
    draw(316, 26, tick(34, { seed: 2 }));
    draw(318, 74, cross(30, 30, { seed: 4 }), { colour: spot1 });
    draw(30, 96, crossOut(110, 26, { seed: 7 }));
    draw(166, 90, arrow([0, 40], [92, 6], { seed: 9 }), { colour: spot2 });
    draw(30, 138, freehand([[[0, 34], [22, 4], [30, 38], [52, 2], [60, 36], [82, 6], [92, 30]]], { seed: 12, nib: "brush", width: 9 }));
    draw(150, 142, scribble(90, 42, { seed: 14 }), { colour: spot1, dense: 0.86 });
    draw(270, 136, zigzag(92, 48, { seed: 21 }));
    draw(24, 226, zigzag(104, 60, { seed: 31 }), { colour: spot1, grain: 0.5 });
    draw(156, 224, speedLines(96, 44, { count: 5, seed: 3 }), { colour: cream, grain: 0.6 });
    draw(276, 224, scribble(96, 56, { seed: 8, nib: "brush" }), { colour: spot2, grain: 0.7 });
    draw(24, 304, underline(340, { seed: 44, nib: "brush", width: 16 }), { colour: cream, grain: 0.75 });
  };
  const close = (x: number, y: number): Paint => (context, store, scale) => { context.translate(-x, -y); scene(context, store, scale); };
  const spots: [number, number][] = [[20, 18], [160, 26], [20, 132], [146, 130], [20, 222]];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      <Bench width={390} height={350} paint={scene} />
      {spots.map(([x, y]) => <Bench key={`${x}-${y}`} width={390} height={350} zoom={4} paint={close(x, y)} />)}
      <Live palette={palette} />
    </div>
  );
}
