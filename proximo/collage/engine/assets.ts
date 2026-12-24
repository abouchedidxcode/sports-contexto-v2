import { LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture } from "three";
import type { Assets } from "../contract";
import { report } from "./report";

const ROOT = "/collage/";
const TRIES = 3;
const RETRY_MS = 350;
const TIME_LIMIT_MS = 15_000;

/** What the loader needs from the graphics side. */
export interface Uploader {
  /** Puts a texture on the graphics card now, so the first frame that shows it does not stumble. */
  upload(texture: Texture): void;
  sharpness: number;
}

export interface DrivenAssets extends Assets {
  /** Sends at most one waiting texture to the graphics card. Called once a frame. */
  update(): void;
  /** Settles when nothing is on its way, or after `limitMs`. */
  settled(limitMs: number): Promise<void>;
  onProgress: ((share: number) => void) | null;
  /** True while something is loading or waiting for the graphics card. */
  readonly busy: boolean;
  dispose(): void;
}

const pause = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Fetches with patience. A missing file is not worth asking for twice; a dropped connection is. */
async function fetchFile(path: string, gone: AbortSignal): Promise<Response | null> {
  for (let i = 0; i < TRIES && !gone.aborted; i++) {
    try {
      const reply = await fetch(ROOT + path, { signal: AbortSignal.any([gone, AbortSignal.timeout(TIME_LIMIT_MS)]) });
      if (reply.ok) return reply;
      if (reply.status < 500) return null;
    } catch { if (gone.aborted) return null; }
    await pause(RETRY_MS * (i + 1));
  }
  return null;
}

let flipWorks: Promise<boolean> | null = null;
/** Older Safari ignores the options of createImageBitmap. A two-pixel picture tells. */
function canFlipBitmaps(): Promise<boolean> {
  flipWorks ??= (async () => {
    if (typeof createImageBitmap !== "function") return false;
    const dots = new ImageData(new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 255]), 1, 2);
    const flipped = await createImageBitmap(dots, { imageOrientation: "flipY", premultiplyAlpha: "none" });
    const board = document.createElement("canvas");
    [board.width, board.height] = [1, 2];
    const pen = board.getContext("2d");
    if (!pen) return false;
    pen.drawImage(flipped, 0, 0);
    return (pen.getImageData(0, 0, 1, 1).data[2] ?? 0) > 200;
  })().catch(() => false);
  return flipWorks;
}

async function decode(reply: Response, path: string): Promise<Texture> {
  if (await canFlipBitmaps()) {
    const bitmap = await createImageBitmap(await reply.blob(), { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
    const texture = new Texture(bitmap);
    texture.flipY = false;
    return texture;
  }
  const picture = new Image();
  picture.src = ROOT + path;
  await picture.decode();
  return new Texture(picture);
}

export function createAssets(uploader: Uploader): DrivenAssets {
  const leaving = new AbortController();
  const textures = new Map<string, Promise<Texture | null>>();
  const files = new Map<string, Promise<unknown>>();
  const waiting: { texture: Texture; ready: () => void }[] = [];
  const owned = new Set<Texture>();
  let [asked, arrived] = [0, 0];

  const free = (texture: Texture): void => {
    owned.delete(texture);
    texture.dispose();
    const picture: unknown = texture.image;
    if (typeof ImageBitmap !== "undefined" && picture instanceof ImageBitmap) picture.close();
  };

  const follow = <T>(work: Promise<T>): Promise<T> => {
    asked += 1;
    void work.then(() => { arrived += 1; assets.onProgress?.(assets.progress); });
    return work;
  };

  const loadTexture = async (path: string, colour: boolean, repeat: boolean): Promise<Texture | null> => {
    try {
      const reply = await fetchFile(path, leaving.signal);
      if (!reply) return null;
      const texture = await decode(reply, path);
      if (leaving.signal.aborted) { texture.dispose(); return null; }
      texture.name = path;
      texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
      if (repeat) { texture.wrapS = RepeatWrapping; texture.wrapT = RepeatWrapping; }
      texture.minFilter = LinearMipmapLinearFilter;
      texture.magFilter = LinearFilter;
      texture.anisotropy = uploader.sharpness;
      texture.needsUpdate = true;
      owned.add(texture);
      await new Promise<void>((resolve) => { waiting.push({ texture, ready: resolve }); });
      return texture;
    } catch (error) {
      if (!leaving.signal.aborted) report(error, `texture ${path}`);
      return null;
    }
  };

  const assets: DrivenAssets = {
    onProgress: null,
    get progress() { return asked === 0 ? 1 : arrived / asked; },
    get busy() { return arrived < asked; },
    texture(path, options = {}) {
      const colour = options.colour ?? true;
      const repeat = options.repeat ?? false;
      const key = `${path}|${colour}|${repeat}`;
      const known = textures.get(key);
      if (known) return known;
      const work = follow(loadTexture(path, colour, repeat));
      textures.set(key, work);
      return work;
    },
    json<T>(path: string): Promise<T | null> {
      const known = files.get(path);
      if (known) return known as Promise<T | null>;
      const work = follow(fetchFile(path, leaving.signal).then((reply) => (reply ? (reply.json() as Promise<T>) : null)).catch((error: unknown) => { report(error, `file ${path}`); return null; }));
      files.set(path, work);
      return work;
    },
    release(path) {
      for (const [key, work] of textures) {
        if (key.slice(0, key.indexOf("|")) !== path) continue;
        textures.delete(key);
        void work.then((texture) => { if (texture) free(texture); });
      }
    },
    update() {
      const next = waiting.shift();
      if (!next) return;
      try { uploader.upload(next.texture); } catch (error) { report(error, `upload of ${next.texture.name}`); }
      next.ready();
    },
    async settled(limitMs) {
      const until = performance.now() + limitMs;
      /* Two quiet looks in a row, because one file often asks for the next. */
      for (let quiet = 0; quiet < 2 && performance.now() < until && !leaving.signal.aborted;) { quiet = assets.busy ? 0 : quiet + 1; await pause(30); }
    },
    dispose() {
      leaving.abort();
      for (const item of waiting.splice(0)) item.ready();
      for (const texture of [...owned]) free(texture);
      textures.clear();
      files.clear();
    },
  };
  return assets;
}
