import { WebGLRenderTarget, type WebGLRenderer } from "three";
import type { FigureFactory, Look, Paint, Rig } from "@/collage/contract/figure";

import { body } from "@/collage/figure-b/body";
import { borderFor, boxFor, Scissors } from "@/collage/figure-b/cut";
import { Loft } from "@/collage/figure-b/loft";
import { PhotoPress } from "@/collage/figure-b/photo";
import { TUNING } from "@/collage/cast/tuning";
import type { Head } from "@/collage/cast/heads";

interface Timing {
  medianMs: number;
  meshMeanMs: number;
  cutMeanMs: number;
  vertices: number;
  geometryUploadBytes: number;
  photoMeanMs: number;
  photoReadbackMedianMs: number;
  photoPlatesBytes: number;
  p95Ms: number;
  worstMs: number;
  includingReadbackMedianMs: number;
  includingReadbackWorstMs: number;
  triangles: number;
  drawCalls: number;
  width: number;
  height: number;
  platesBytes: number;
  sharedTextureBytes: number;
}
function mipBytes(w: number, h: number): number {
  let bytes = 0;
  while (w || h) {
    bytes += Math.max(w, 1) * Math.max(h, 1) * 8;
    w >>= 1;
    h >>= 1;
  }
  return bytes;
}

function mean(run: (i: number) => void): number {
  const start = performance.now();
  for (let i = 0; i < 200; i++) run(i);
  return +((performance.now() - start) / 200).toFixed(4);
}

export function benchmark(
  renderer: WebGLRenderer,
  factory: FigureFactory,
  look: Look,
  paint: Paint,
  poses: Rig[],
  head: Head,
): Record<string, Timing> {
  const timings: Record<string, Timing> = {};

  const pixel = new Uint8Array(4);
  const mesh = new Loft(),
    scissors = new Scissors(),
    press = new PhotoPress();
  const { bones } = poses[0]!;
  const border = borderFor(bones.body + bones.head);
  const previous = renderer.info.autoReset;
  renderer.info.autoReset = false;

  for (const detail of ["hero", "court", "small"] as const) {
    const posesMs: number[] = [],
      completed: number[] = [];
    const figure = factory.figure(look, poses[0]!.bones, paint, detail);
    const picture = figure.print(poses[0]!);
    const { width, height } = picture.ink.image as { width: number; height: number };
    const target = picture.ink.renderTarget;
    if (!(target instanceof WebGLRenderTarget)) throw new Error("No ink render target");
    const drain = (): void => renderer.readRenderTargetPixels(target, 0, 0, 1, 1, pixel, 0, 1);
    drain();
    for (let i = 0; i < 240; i++) {
      const rig = poses[i % poses.length]!;
      renderer.info.reset();
      const begin = performance.now();
      figure.print(rig);
      const duration = performance.now() - begin;
      drain();
      if (i >= 40) {
        posesMs.push(duration);
        completed.push(performance.now() - begin);
      }
    }
    completed.sort((a, b) => a - b);
    posesMs.sort((a, b) => a - b);
    const { triangles, calls } = renderer.info.render;
    mesh.detail = detail;
    const meshMeanMs = mean((i) => body(mesh, poses[i % poses.length]!, look));
    const cutMeanMs = mean(() => {
      scissors.cut(mesh, boxFor(mesh, 2 * border), border);
    });
    const snap = (): WebGLRenderTarget => {
      if (!head.photo) throw new Error("Missing benchmark photo");
      const rig = poses[0]!,
        angle = picture.anchors.neck.angle;
      const photoTarget = press.expose(
        renderer,
        head.photo,
        {
          x: rig.at.neck[0] + Math.sin(angle) * TUNING.throat,
          y: rig.at.neck[1] + Math.cos(angle) * TUNING.throat,
          angle: head.tilt - angle,
          pin: head.pin,
          neck: head.neck,
          height: head.height,
        },
        picture,
        false,
      ).plate.renderTarget;
      if (!(photoTarget instanceof WebGLRenderTarget)) throw new Error("No film render target");
      return photoTarget;
    };
    figure.print(poses[0]!);
    const film = snap();
    const drainFilm = (): void => renderer.readRenderTargetPixels(film, 0, 0, 1, 1, pixel, 0, 1);
    drainFilm();
    const exposed: number[] = [],
      finished: number[] = [];
    for (let i = 0; i < 240; i++) {
      const begin = performance.now();
      snap();
      const duration = performance.now() - begin;
      drainFilm();
      if (i >= 40) {
        exposed.push(duration);
        finished.push(performance.now() - begin);
      }
    }
    finished.sort((a, b) => a - b);
    const photoMeanMs = +(exposed.reduce((sum, v) => sum + v, 0) / exposed.length).toFixed(4);
    timings[detail] = {
      meshMeanMs,
      cutMeanMs,
      photoMeanMs,
      photoReadbackMedianMs: +((finished[99]! + finished[100]!) * 0.5).toFixed(3),
      photoPlatesBytes: mipBytes(film.width, film.height),
      vertices: mesh.count,
      geometryUploadBytes: mesh.count * 36 + mesh.indices * 2,
      medianMs: +((posesMs[99]! + posesMs[100]!) * 0.5).toFixed(3),
      p95Ms: +posesMs[189]!.toFixed(3),
      worstMs: +posesMs[199]!.toFixed(3),
      includingReadbackMedianMs: +((completed[99]! + completed[100]!) * 0.5).toFixed(3),
      includingReadbackWorstMs: +completed[199]!.toFixed(3),
      triangles,
      drawCalls: calls,
      width,
      height,
      platesBytes: mipBytes(width, height),
      sharedTextureBytes: width * height * 12,
    };
    figure.dispose();
  }
  renderer.info.autoReset = previous;
  mesh.geometry.dispose();
  press.dispose();
  return timings;
}
