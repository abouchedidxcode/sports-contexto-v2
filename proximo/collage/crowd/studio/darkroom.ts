/** Takes the pictures: one subject, one frame, one exposure, read back as plain numbers. Runs only in the bake, never in the game. */

export type Numbers = Readonly<Record<string, number | readonly number[]>>;

export interface Shot {
  /** Left, bottom, width and height in scene units. */
  readonly frame: readonly [number, number, number, number];
  readonly width: number;
  readonly height: number;
  /** Scene units in one world unit. */
  readonly unit: number;
  readonly samples: number;
  readonly numbers: Numbers;
}

/** Rows run from the bottom up. Everything is 0 to 255. */
export interface Print {
  readonly width: number;
  readonly height: number;
  /** Light, cover, key light, unused. */
  readonly photo: Uint8Array;
  /** Skin, cloth, hair, trim. */
  readonly stuff: Uint8Array;
}

export interface Darkroom {
  /** Loads a subject: a fragment shader with a `scene`. */
  load(name: string, fragment: string): void;
  expose(name: string, shot: Shot): Print;
}

const LARGEST = 1024;
const VERTEX = "#version 300 es\nin vec2 at;\nvoid main() { gl_Position = vec4(at, 0.0, 1.0); }";

function compiled(gl: WebGL2RenderingContext, kind: number, source: string): WebGLShader {
  const shader = gl.createShader(kind);
  if (!shader) throw new Error("no shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "a shader did not compile");
  return shader;
}

export function createDarkroom(): Darkroom {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: false, powerPreference: "high-performance" });
  if (!context) throw new Error("WebGL 2 is needed to print the crowd");
  const gl = context;
  const programs = new Map<string, WebGLProgram>();
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tray = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, tray);
  for (const slot of [0, 1]) {
    const sheet = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, sheet);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, LARGEST, LARGEST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + slot, gl.TEXTURE_2D, sheet, 0);
  }
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

  const set = (program: WebGLProgram, numbers: Numbers): void => {
    for (const [name, value] of Object.entries(numbers)) {
      const place = gl.getUniformLocation(program, name) ?? gl.getUniformLocation(program, `${name}[0]`);
      if (!place) continue;
      if (typeof value === "number") gl.uniform1f(place, value);
      else if (name.startsWith("uAll")) gl.uniform4fv(place, value);
      else if (value.length === 2) gl.uniform2fv(place, value);
      else if (value.length === 3) gl.uniform3fv(place, value);
      else if (value.length === 9) gl.uniformMatrix3fv(place, false, value);
      else gl.uniform4fv(place, value);
    }
  };

  return {
    load(name, fragment) {
      const program = gl.createProgram();
      gl.attachShader(program, compiled(gl, gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compiled(gl, gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;\nprecision highp int;\n${fragment}`));
      gl.bindAttribLocation(program, 0, "at");
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "a program did not link");
      programs.set(name, program);
    },
    expose(name, shot) {
      const program = programs.get(name);
      if (!program) throw new Error(`nobody called ${name} in the studio`);
      if (shot.width > LARGEST || shot.height > LARGEST) throw new Error("the picture is too large for the tray");
      gl.useProgram(program);
      set(program, { ...shot.numbers, uFrame: shot.frame, uPixels: [shot.width, shot.height], uUnit: shot.unit, uGrid: shot.samples });
      gl.viewport(0, 0, shot.width, shot.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const read = (slot: number): Uint8Array => {
        const out = new Uint8Array(shot.width * shot.height * 4);
        gl.readBuffer(gl.COLOR_ATTACHMENT0 + slot);
        gl.readPixels(0, 0, shot.width, shot.height, gl.RGBA, gl.UNSIGNED_BYTE, out);
        return out;
      };
      return { width: shot.width, height: shot.height, photo: read(0), stuff: read(1) };
    },
  };
}
