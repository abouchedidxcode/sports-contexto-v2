/** The kit for the 3D stage. Kept apart, so the interface never loads three.js through it. */
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace } from "three";
import type { StockPixels, Picture } from "./raster/picture";
import { bled, stockTexels } from "./stock/texels";
import { inkTexels } from "./stroke/print";
import type { InkPicture } from "./stroke/print";

/** A printed picture as a texture, the right way up, with clean edges. Use it with `transparent: true` or an alpha test. */
export function pictureTexture(picture: Picture): DataTexture {
  const texture = new DataTexture(bled(picture).data, picture.width, picture.height, RGBAFormat);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = true;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** A stroke that a shader draws by itself with `dkInk(texture(map, uv), share)`. */
export function inkTexture(picture: InkPicture): DataTexture {
  const texture = new DataTexture(inkTexels(picture), picture.width, picture.height, RGBAFormat);
  texture.colorSpace = NoColorSpace;
  texture.flipY = true;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** A repeating stock for `dkStock`. */
export function stockTexture(stock: StockPixels): DataTexture {
  const texture = new DataTexture(stockTexels(stock), stock.size, stock.rows, RGBAFormat);
  texture.colorSpace = NoColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
