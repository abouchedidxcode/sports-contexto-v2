import { ClampToEdgeWrapping, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, NoColorSpace, RGBAFormat, RedFormat, Texture } from "three";
import picture from "./crowd.webp";
import numbers from "./crowd.json";
import { CELL, type SheetTable } from "./table";

/** The printed crowd: one grey sheet and its table, made by `tools/bake.mjs`. Both crowds of a page turn share it. */
export const TABLE = numbers as unknown as SheetTable;

/** Texels for one picture in the cell texture. */
const WIDE = 3;

export interface Sheet {
  readonly grey: Texture;
  /** For each picture: photo box, left and bottom edge, colour tile, outline tile, photo pixels in one unit, what it is. */
  readonly cells: DataTexture;
  readonly ready: Promise<boolean>;
  /** True from the moment there is something to print with. */
  readonly loaded: boolean;
  /** The graphics card forgot everything. The picture itself was let go after its first trip there, so it is fetched again. */
  restore(): void;
  release(): void;
}

const addressOf = (file: unknown): string => (typeof file === "string" ? file : (file as { src: string }).src);

function cellTexture(): DataTexture {
  const count = TABLE.cells.length / CELL;
  const data = new Float32Array(count * WIDE * 4);
  for (let i = 0; i < count; i++) {
    const [x = 0, y = 0, width = 0, height = 0, left = 0, bottom = 0, colourX = 0, colourY = 0, farX = 0, farY = 0, density = 0, kind = 0] = TABLE.cells.slice(i * CELL, (i + 1) * CELL);
    data.set([x, y, width, height, left / 1000, bottom / 1000, colourX, colourY, farX, farY, TABLE.densities[density] ?? 100, kind], i * WIDE * 4);
  }
  const texture = new DataTexture(data, WIDE, count, RGBAFormat, FloatType);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

async function decoded(reply: Response): Promise<ImageBitmap | HTMLImageElement> {
  const blob = await reply.blob();
  try {
    return await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  } catch {
    const image = new Image();
    image.src = reply.url;
    await image.decode();
    return image;
  }
}

let shared: { sheet: Sheet; users: number } | null = null;

/** The one sheet. Every call must be answered by a `release`. */
export function borrowSheet(failed: (error: unknown) => void): Sheet {
  if (shared) { shared.users++; return shared.sheet; }
  const grey = new Texture();
  grey.format = RedFormat;
  grey.colorSpace = NoColorSpace;
  grey.flipY = false;
  grey.unpackAlignment = 1;
  grey.wrapS = ClampToEdgeWrapping;
  grey.wrapT = ClampToEdgeWrapping;
  grey.magFilter = LinearFilter;
  grey.minFilter = LinearMipmapLinearFilter;
  grey.generateMipmaps = true;
  grey.onUpdate = () => { if (typeof ImageBitmap !== "undefined" && grey.image instanceof ImageBitmap) grey.image.close(); };
  const cells = cellTexture();
  let [gone, loaded, loading] = [false, false, false];
  const load = async (): Promise<boolean> => {
    loading = true;
    try {
      for (let i = 0; i < 3 && !gone; i++) {
        try {
          const reply = await fetch(addressOf(picture));
          if (!reply.ok) throw new Error(`the crowd's sheet answered ${reply.status}`);
          const bitmap = await decoded(reply);
          if (gone) return false;
          grey.image = bitmap;
          grey.needsUpdate = true;
          loaded = true;
          return true;
        } catch (error) {
          if (i === 2) failed(error);
          else await new Promise((resolve) => { setTimeout(resolve, 400 * (i + 1)); });
        }
      }
      return false;
    } finally { loading = false; }
  };
  const sheet: Sheet = {
    grey, cells, ready: load(),
    get loaded() { return loaded; },
    restore() {
      if (loading) return;
      loaded = false;
      void load();
    },
    release() {
      if (!shared || --shared.users > 0) return;
      gone = true;
      grey.dispose();
      cells.dispose();
      shared = null;
    },
  };
  shared = { sheet, users: 1 };
  return sheet;
}
