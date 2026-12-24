"use client";
import { useEffect, useRef } from "react";
import { DRAW_GLSL, loadPixels, stockTexels } from "@/collage/draw";
import type { PixelStore, StockName, WearName } from "@/collage/draw";

const HEAD = "#version 300 es\nprecision highp float;\nuniform vec2 size;\nuniform float sharp;\nout vec4 colour;\n";
const VERTEX = "#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }";

/** A texture for a snippet: one byte per pixel or four. */
export interface Feed { data: Uint8Array; width: number; height: number; still?: boolean }

function compile(gl: WebGL2RenderingContext, kind: number, source: string): WebGLShader {
  const shader = gl.createShader(kind);
  if (!shader) throw new Error("no shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`shader: ${gl.getShaderInfoLog(shader)}`);
  return shader;
}

function upload(gl: WebGL2RenderingContext, unit: number, { data, width, height, still }: Feed): void {
  const isGrey = data.length === width * height;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, isGrey ? gl.R8 : gl.RGBA, width, height, 0, isGrey ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, still ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
  if (still) for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
}

export interface GlBenchProps {
  width: number;
  height: number;
  /** Turns `p` (CSS pixels, y down) into `colour`. Samplers: `tooth` always, `map` with a stock, `wear` with a wear, and what `feed` brings. */
  body: string;
  stock?: StockName;
  wear?: WearName;
  feed?: (store: PixelStore) => Record<string, Feed>;
}

/** Runs the shader snippets on a plain rectangle. */
export function GlBench({ width, height, body, stock, wear, feed }: GlBenchProps): React.ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(feed);
  latest.current = feed;
  useEffect(() => {
    let gone = false;
    window.__drawBusy = (window.__drawBusy ?? 0) + 1;
    const done = (): void => { window.__drawBusy = (window.__drawBusy ?? 1) - 1; };
    void loadPixels(stock ? [stock, "core"] : ["core"], wear ? [wear] : []).then((store) => {
      const target = canvas.current;
      const gl = target?.getContext("webgl2", { preserveDrawingBuffer: true });
      if (gone || !target || !gl) return done();
      const sharp = Math.max(2, window.devicePixelRatio);
      target.width = width * sharp;
      target.height = height * sharp;
      const feeds: Record<string, Feed> = { ...latest.current?.(store) };
      const [held, worn] = [stock ? store.stock[stock] : undefined, wear ? store.wear[wear] : undefined];
      if (store.tooth) feeds.tooth = { data: store.tooth.marks, width: store.tooth.size, height: store.tooth.size };
      if (held) feeds.map = { data: stockTexels(held), width: held.size, height: held.rows };
      if (worn) feeds.wear = { data: worn.marks, width: worn.size, height: worn.size };
      const names = Object.keys(feeds);
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, `${HEAD}${names.map((name) => `uniform sampler2D ${name};\n`).join("")}${DRAW_GLSL}\nvoid main() { vec2 p = vec2(gl_FragCoord.x, size.y * sharp - gl_FragCoord.y) / sharp; ${body} }`));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`program: ${gl.getProgramInfoLog(program)}`);
      gl.useProgram(program);
      names.forEach((name, unit) => { upload(gl, unit, feeds[name] as Feed); gl.uniform1i(gl.getUniformLocation(program, name), unit); });
      gl.uniform2f(gl.getUniformLocation(program, "size"), width, height);
      gl.uniform1f(gl.getUniformLocation(program, "sharp"), sharp);
      gl.viewport(0, 0, target.width, target.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      done();
    }, done);
    return () => { gone = true; };
  }, [width, height, body, stock, wear]);
  return <canvas ref={canvas} style={{ width, height, display: "block" }} />;
}
