"use client";
import { useEffect, useRef } from "react";
import { DRAW_GLSL, loadPixels, stockTexels } from "@/collage/draw";
import type { StockName } from "@/collage/draw";

const HEAD = "#version 300 es\nprecision highp float;\nuniform vec2 size;\nuniform float sharp;\nuniform float time;\nuniform sampler2D map;\nout vec4 colour;\n";
const VERTEX = "#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }";

function compile(gl: WebGL2RenderingContext, kind: number, source: string): WebGLShader {
  const shader = gl.createShader(kind);
  if (!shader) throw new Error("no shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`shader: ${gl.getShaderInfoLog(shader)}`);
  return shader;
}

/** Runs the shader snippets on a plain rectangle. `body` turns `p` (CSS pixels, y down) into `colour`. */
export function GlBench({ width, height, body, stock }: { width: number; height: number; body: string; stock?: StockName }): React.ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let gone = false;
    window.__drawBusy = (window.__drawBusy ?? 0) + 1;
    const done = (): void => { window.__drawBusy = (window.__drawBusy ?? 1) - 1; };
    void loadPixels(stock ? [stock] : [], []).then((store) => {
      const target = canvas.current;
      const gl = target?.getContext("webgl2", { preserveDrawingBuffer: true });
      if (gone || !target || !gl) return done();
      const sharp = Math.max(2, window.devicePixelRatio);
      target.width = width * sharp;
      target.height = height * sharp;
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, `${HEAD}${DRAW_GLSL}\nvoid main() { vec2 p = vec2(gl_FragCoord.x, size.y * sharp - gl_FragCoord.y) / sharp; ${body} }`));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`program: ${gl.getProgramInfoLog(program)}`);
      gl.useProgram(program);
      const held = stock ? store.stock[stock] : undefined;
      if (held) {
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, held.size, held.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, stockTexels(held));
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      }
      gl.uniform2f(gl.getUniformLocation(program, "size"), width, height);
      gl.uniform1f(gl.getUniformLocation(program, "sharp"), sharp);
      gl.uniform1f(gl.getUniformLocation(program, "time"), 0.5);
      gl.viewport(0, 0, target.width, target.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      done();
    }, done);
    return () => { gone = true; };
  }, [width, height, body, stock]);
  return <canvas ref={canvas} style={{ width, height, display: "block" }} />;
}
