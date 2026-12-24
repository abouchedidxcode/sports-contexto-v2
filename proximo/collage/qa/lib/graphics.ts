import type { Page } from "@playwright/test";

/**
 * Adds up everything the page puts on the graphics card, from the calls that put it there. No browser tells this number, and it is the one that
 * closes a tab on a phone. Runs in the page before anything else, costs a few microseconds an upload and nothing a frame.
 */
export interface Graphics {
  /** Bytes on the card now. */
  textures: number;
  buffers: number;
  renderbuffers: number;
  /** What the visible canvas itself needs: its pictures, depth, and samples if it is antialiased. An estimate, browsers do not say. */
  screen: number;
  total: number;
  peak: number;
  counts: { textures: number; buffers: number; renderbuffers: number; contexts: number; lost: number };
  /** Samples a pixel of the visible canvas and of the biggest target drawn to off screen. 0 is none. */
  samples: { screen: number; targets: number };
  /** The biggest textures, to know where to save. */
  biggest: { width: number; height: number; bytes: number }[];
  /** Memory of 2D drawing sheets still held by the page, and pictures decoded for an upload that were never let go. */
  sheets: { count: number; bytes: number };
  bitmaps: { count: number; bytes: number };
  /** Every upload over 64 KB, by the page's clock. A big one in the middle of a movement is a hitch. */
  uploads: { at: number; bytes: number }[];
}
/** A 2D sheet the page still holds, and the calls that led to it. */
export interface Sheet { width: number; height: number; stack: string }
/** What the card holds, one by one, for `owners.ts` to put names to. */
export interface Ledger { textures: Map<WebGLTexture, { bytes: number; width: number; height: number; stack: string }>; buffers: Map<WebGLBuffer, { bytes: number; data: WeakRef<object> | null }>; targets: Target[] }
/** Room a target needs besides its picture: depth, and every sample of an antialiased one. Nobody ever sees it. */
export interface Target { bytes: number; width: number; height: number; samples: number; stack: string }
declare global { interface Window { __graphics?: () => Graphics; __sheets?: () => Sheet[]; __ledger?: () => Ledger } }

function count(): void {
  if (window.__graphics || window.top !== window) return;
  type Gl = WebGL2RenderingContext;
  interface Held { bytes: number; width: number; height: number; levels: Map<string, number>; mips: boolean; stack: string }
  const textures = new Map<WebGLTexture, Held>();
  const buffers = new Map<WebGLBuffer, number>();
  const sources = new Map<WebGLBuffer, WeakRef<object>>();
  const targets = new Map<WebGLRenderbuffer, Target>();
  const contexts: { gl: Gl; lost: boolean }[] = [];
  const sheets: { ref: WeakRef<HTMLCanvasElement | OffscreenCanvas>; stack: string }[] = [];
  const bitmaps: { ref: WeakRef<ImageBitmap>; bytes: number; closed: boolean }[] = [];
  let uploads: { at: number; bytes: number }[] = [];
  let peak = 0;
  let samplesUsed = 0;

  const SIZES: Record<number, number> = {
    0x8229: 1, 0x1903: 1, 0x1909: 1, 0x1906: 1, 0x8d48: 1, 0x8232: 1, 0x8231: 1, 0x822b: 2, 0x8227: 2, 0x190a: 2, 0x822d: 2, 0x8234: 2, 0x8233: 2, 0x8056: 2, 0x8057: 2, 0x8d62: 2, 0x81a5: 2,
    0x822f: 4, 0x822e: 4, 0x8236: 4, 0x881a: 8, 0x881b: 8, 0x8230: 8, 0x8cad: 8, 0x8814: 16, 0x8815: 16, 0x8d70: 16,
  };
  const bytesOf = (format: number, type = 0): number => {
    const known = SIZES[format];
    if (known) return known;
    const parts = format === 0x1908 || format === 0x1907 ? 4 : 0;
    if (parts && type === 0x1406) return 16;
    if (parts && type === 0x140b) return 8;
    return 4;
  };
  const bindingOf = (target: number): number => (target === 0x0de1 ? 0x8069 : target === 0x806f ? 0x806a : target === 0x8c1a ? 0x8c1d : 0x8514);
  const bufferBinding: Record<number, number> = { 0x8892: 0x8894, 0x8893: 0x8895, 0x8a11: 0x8a28, 0x88eb: 0x88ed, 0x88ec: 0x88ef, 0x8c8e: 0x8c8f, 0x8f36: 0x8f36, 0x8f37: 0x8f37 };
  const sumOf = (list: Iterable<number>): number => { let sum = 0; for (const value of list) sum += value; return sum; };
  const here = (): string => new Error().stack ?? "";
  const hidden = (): number => sumOf([...targets.values()].map(({ bytes }) => bytes));
  const held = (texture: Held): number => sumOf(texture.levels.values()) * (texture.mips ? 4 / 3 : 1);
  const screenBytes = (): number => sumOf(contexts.filter(({ lost }) => !lost).map(({ gl }) => {
    const about = gl.getContextAttributes();
    const samples = about?.antialias ? Number(gl.getParameter(gl.SAMPLES)) || 4 : 0;
    const pixels = gl.drawingBufferWidth * gl.drawingBufferHeight;
    const deep = about?.depth || about?.stencil ? 4 : 0;
    return pixels * (4 * 3 + deep + (samples ? samples * (4 + deep) : 0));
  }));
  const parts = (): { textures: number; buffers: number; renderbuffers: number; screen: number } => ({ textures: sumOf([...textures.values()].map(held)), buffers: sumOf(buffers.values()), renderbuffers: hidden(), screen: screenBytes() });
  const note = (bytes: number): void => {
    if (bytes >= 65_536) uploads.push({ at: performance.now(), bytes });
    if (uploads.length > 4000) uploads = uploads.slice(-3000);
    const now = parts();
    peak = Math.max(peak, now.textures + now.buffers + now.renderbuffers + now.screen);
  };
  const sizeOf = (source: unknown): [number, number] => {
    const item = source as { naturalWidth?: number; videoWidth?: number; displayWidth?: number; width?: number; naturalHeight?: number; videoHeight?: number; displayHeight?: number; height?: number };
    return [item?.naturalWidth || item?.videoWidth || item?.displayWidth || Number(item?.width) || 0, item?.naturalHeight || item?.videoHeight || item?.displayHeight || Number(item?.height) || 0];
  };
  const put = (gl: Gl, target: number, level: number, width: number, height: number, depth: number, bytes: number): void => {
    const texture = gl.getParameter(bindingOf(target)) as WebGLTexture | null;
    if (!texture) return;
    const now = textures.get(texture) ?? { bytes: 0, width: 0, height: 0, levels: new Map<string, number>(), mips: false, stack: here() };
    now.levels.set(`${target}:${level}`, width * height * depth * bytes);
    if (level === 0) { now.width = width; now.height = height; }
    textures.set(texture, now);
    note(width * height * depth * bytes);
  };

  const wrap = <Name extends string>(proto: object, name: Name, after: (gl: Gl, args: number[], result: unknown) => void): void => {
    const target = proto as Record<string, (...args: unknown[]) => unknown>;
    const real = target[name];
    if (typeof real !== "function") return;
    target[name] = function (this: Gl, ...args: unknown[]): unknown {
      const result = real.apply(this, args);
      try { after(this, args as number[], result); } catch { /* counting must never break the game */ }
      return result;
    };
  };
  for (const Context of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!Context) continue;
    const proto = Context.prototype;
    wrap(proto, "texImage2D", (gl, args) => {
      const [target = 0, level = 0, format = 0] = args;
      if (args.length >= 9) put(gl, target, level, args[3] ?? 0, args[4] ?? 0, 1, bytesOf(format, args[7]));
      else { const [width, height] = sizeOf(args[5]); put(gl, target, level, width, height, 1, bytesOf(format, args[4])); }
    });
    wrap(proto, "texImage3D", (gl, args) => put(gl, args[0] ?? 0, args[1] ?? 0, args[3] ?? 0, args[4] ?? 0, args[5] ?? 1, bytesOf(args[2] ?? 0, args[8])));
    const storage = (gl: Gl, args: number[], depth: number): void => {
      const [target = 0, levels = 1, format = 0, width = 0, height = 0] = args;
      for (let level = 0; level < levels; level++) for (const face of target === 0x8513 ? [0, 1, 2, 3, 4, 5].map((side) => 0x8515 + side) : [target]) {
        const texture = gl.getParameter(bindingOf(target)) as WebGLTexture | null;
        if (!texture) return;
        const now = textures.get(texture) ?? { bytes: 0, width, height, levels: new Map<string, number>(), mips: false, stack: here() };
        now.levels.set(`${face}:${level}`, Math.max(1, width >> level) * Math.max(1, height >> level) * depth * bytesOf(format));
        textures.set(texture, now);
      }
      note(0);
    };
    wrap(proto, "texStorage2D", (gl, args) => storage(gl, args, 1));
    wrap(proto, "texStorage3D", (gl, args) => storage(gl, args, args[5] ?? 1));
    wrap(proto, "texSubImage2D", (_gl, args) => { const [width, height] = args.length >= 9 ? [args[4] ?? 0, args[5] ?? 0] : sizeOf(args[6]); note(width * height * 4); });
    wrap(proto, "copyTexImage2D", (gl, args) => put(gl, args[0] ?? 0, args[1] ?? 0, args[5] ?? 0, args[6] ?? 0, 1, bytesOf(args[2] ?? 0)));
    wrap(proto, "compressedTexImage2D", (gl, args) => {
      const data = args[6] as unknown as { byteLength?: number } | number;
      const bytes = typeof data === "number" ? data : data?.byteLength ?? 0;
      put(gl, args[0] ?? 0, args[1] ?? 0, args[3] ?? 0, args[4] ?? 0, 1, bytes / Math.max(1, (args[3] ?? 1) * (args[4] ?? 1)));
    });
    wrap(proto, "generateMipmap", (gl, args) => { const texture = gl.getParameter(bindingOf(args[0] ?? 0)) as WebGLTexture | null; const now = texture ? textures.get(texture) : undefined; if (now && now.levels.size <= 6) now.mips = true; note(0); });
    wrap(proto, "deleteTexture", (_gl, args) => { textures.delete(args[0] as unknown as WebGLTexture); });
    wrap(proto, "bufferData", (gl, args) => {
      const buffer = gl.getParameter(bufferBinding[args[0] ?? 0] ?? 0x8894) as WebGLBuffer | null;
      const data = args[1] as unknown as { byteLength?: number } | number | null;
      const bytes = typeof data === "number" ? data : data?.byteLength ?? 0;
      if (buffer) buffers.set(buffer, bytes);
      if (buffer && data && typeof data === "object") sources.set(buffer, new WeakRef(data));
      note(bytes);
    });
    wrap(proto, "deleteBuffer", (_gl, args) => { buffers.delete(args[0] as unknown as WebGLBuffer); sources.delete(args[0] as unknown as WebGLBuffer); });
    const keep = (gl: Gl, samples: number, format: number, width: number, height: number): void => {
      const target = gl.getParameter(0x8ca7) as WebGLRenderbuffer | null;
      samplesUsed = Math.max(samplesUsed, samples);
      if (target) targets.set(target, { bytes: width * height * bytesOf(format) * Math.max(1, samples), width, height, samples, stack: here() });
      note(0);
    };
    wrap(proto, "renderbufferStorage", (gl, args) => keep(gl, 0, args[1] ?? 0, args[2] ?? 0, args[3] ?? 0));
    wrap(proto, "renderbufferStorageMultisample", (gl, args) => keep(gl, args[1] ?? 0, args[2] ?? 0, args[3] ?? 0, args[4] ?? 0));
    wrap(proto, "deleteRenderbuffer", (_gl, args) => { targets.delete(args[0] as unknown as WebGLRenderbuffer); });
  }

  for (const Canvas of [window.HTMLCanvasElement, window.OffscreenCanvas]) {
    if (!Canvas) continue;
    const seen = new WeakSet<object>();
    const proto = Canvas.prototype as unknown as { getContext: (...args: unknown[]) => unknown };
    const real = proto.getContext;
    proto.getContext = function (this: HTMLCanvasElement | OffscreenCanvas, ...args: unknown[]): unknown {
      const context = real.apply(this, args);
      if (context && !seen.has(this)) {
        seen.add(this);
        if (String(args[0]).startsWith("webgl")) {
          const entry = { gl: context as Gl, lost: false };
          contexts.push(entry);
          this.addEventListener("webglcontextlost", () => { entry.lost = true; textures.clear(); buffers.clear(); targets.clear(); });
          this.addEventListener("webglcontextrestored", () => { entry.lost = false; });
        } else if (args[0] === "2d") sheets.push({ ref: new WeakRef(this), stack: new Error().stack ?? "" });
      }
      return context;
    };
  }
  const decode = window.createImageBitmap?.bind(window);
  if (decode) {
    window.createImageBitmap = (async (...args: Parameters<typeof createImageBitmap>): Promise<ImageBitmap> => {
      const bitmap = await decode(...args);
      const entry = { ref: new WeakRef(bitmap), bytes: bitmap.width * bitmap.height * 4, closed: false };
      const close = bitmap.close.bind(bitmap);
      bitmap.close = (): void => { entry.closed = true; close(); };
      bitmaps.push(entry);
      return bitmap;
    }) as typeof createImageBitmap;
  }

  const standing = (): { sheet: HTMLCanvasElement | OffscreenCanvas; stack: string }[] => sheets.flatMap(({ ref, stack }) => { const sheet = ref.deref(); return sheet && sheet.width * sheet.height > 1 ? [{ sheet, stack }] : []; });
  Object.defineProperty(window, "__ledger", { value: (): Ledger => ({
    textures: new Map([...textures].map(([texture, now]) => [texture, { bytes: held(now), width: now.width, height: now.height, stack: now.stack }])), targets: [...targets.values()],
    buffers: new Map([...buffers].map(([buffer, bytes]) => [buffer, { bytes, data: sources.get(buffer) ?? null }])),
  }) });
  Object.defineProperty(window, "__sheets", { value: (): Sheet[] => standing().map(({ sheet, stack }) => ({ width: sheet.width, height: sheet.height, stack })) });
  Object.defineProperty(window, "__graphics", { value: (): Graphics => {
    const now = parts();
    const total = now.textures + now.buffers + now.renderbuffers + now.screen;
    peak = Math.max(peak, total);
    const alive = standing().map(({ sheet }) => sheet);
    const open = bitmaps.filter(({ ref, closed }) => !closed && ref.deref() !== undefined);
    const taken = uploads;
    uploads = [];
    return {
      ...now, total, peak, uploads: taken,
      counts: { textures: textures.size, buffers: buffers.size, renderbuffers: targets.size, contexts: contexts.length, lost: contexts.filter(({ lost }) => lost).length },
      samples: { screen: Math.max(0, ...contexts.map(({ gl }) => (gl.getContextAttributes()?.antialias ? Number(gl.getParameter(gl.SAMPLES)) : 0))), targets: samplesUsed },
      biggest: [...textures.values()].map((texture) => ({ width: texture.width, height: texture.height, bytes: Math.round(held(texture)) })).sort((one, two) => two.bytes - one.bytes).slice(0, 12),
      sheets: { count: alive.length, bytes: sumOf(alive.map((sheet) => sheet.width * sheet.height * 4)) },
      bitmaps: { count: open.length, bytes: sumOf(open.map(({ bytes }) => bytes)) },
    };
  } });
}

export const GRAPHICS = `(${count.toString()})()`;

export const graphicsOf = (page: Page): Promise<Graphics | null> => page.evaluate(() => window.__graphics?.() ?? null).catch(() => null);
