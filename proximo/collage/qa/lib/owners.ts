import type { Page } from "@playwright/test";
import { trail } from "./blame";

/** Who holds room on the graphics card: a branch of the stage by its names, or, for what is not on the stage, the calls that made it. */
export interface Owner { who: string; textures: number; buffers: number; pieces: number; stack?: string }

interface Thing { name: string; type: string; parent: Thing | null; geometry?: { attributes: Record<string, { array?: object; data?: { array: object } }>; index: { array: object } | null }; material?: unknown; customDepthMaterial?: unknown; skeleton?: { boneTexture: object | null } }

/**
 * Walks everything the stage shows or hides and puts names to what the card holds. `depth` is how many names deep the list goes. What is left over
 * belongs to nobody on the stage: targets to draw into, things kept for later, or things that were taken away and never let go.
 */
function ownersIn(depth: number): Owner[] {
  const ledger = window.__ledger?.();
  const context = (window as unknown as { __stage?: { stage: { context: { scene: Thing & { traverse(visit: (thing: Thing) => void): void }; renderer: { properties: { get(item: object): { __webglTexture?: WebGLTexture } } } } } } }).__stage?.stage.context;
  if (!ledger || !context) return [];
  const { scene, renderer: { properties } } = context;
  const byArray = new Map<object, { buffer: WebGLBuffer; bytes: number }>();
  for (const [buffer, { bytes, data }] of ledger.buffers) { const array = data?.deref(); if (array) byArray.set(array, { buffer, bytes }); }
  const owners = new Map<string, Owner>();
  const usedTextures = new Set<WebGLTexture>();
  const usedBuffers = new Set<WebGLBuffer>();
  const add = (who: string, textures: number, buffers: number, stack?: string): void => {
    const owner = owners.get(who) ?? { who, textures: 0, buffers: 0, pieces: 0, ...(stack ? { stack } : {}) };
    owner.textures += textures;
    owner.buffers += buffers;
    owner.pieces += 1;
    owners.set(who, owner);
  };
  const isTexture = (item: unknown): item is object => typeof item === "object" && item !== null && (item as { isTexture?: boolean }).isTexture === true;
  const texturesOf = (material: unknown): object[] => {
    const found: object[] = [];
    const look = (item: unknown, deep: number): void => {
      if (isTexture(item)) { found.push(item); return; }
      if (deep > 2 || typeof item !== "object" || item === null || ArrayBuffer.isView(item)) return;
      for (const value of Array.isArray(item) ? item.slice(0, 64) : Object.values(item)) look(value, deep + 1);
    };
    for (const one of Array.isArray(material) ? material : [material]) { look(one, 1); look((one as { uniforms?: unknown } | null)?.uniforms, 0); }
    return found;
  };
  const nameOf = (thing: Thing): string => {
    const names: string[] = [];
    for (let at: Thing | null = thing; at?.parent; at = at.parent) names.unshift(at.name || at.type.toLowerCase());
    return names.slice(0, depth).join(" > ") || "the stage";
  };
  scene.traverse((thing) => {
    const who = nameOf(thing);
    const { geometry } = thing;
    if (geometry) for (const attribute of [...Object.values(geometry.attributes), geometry.index]) {
      const array = attribute ? (attribute as { array?: object; data?: { array: object } }).data?.array ?? (attribute as { array?: object }).array : undefined;
      const known = array ? byArray.get(array) : undefined;
      if (known && !usedBuffers.has(known.buffer)) { usedBuffers.add(known.buffer); add(who, 0, known.bytes); }
    }
    for (const texture of [...texturesOf(thing.material), ...texturesOf(thing.customDepthMaterial), ...(thing.skeleton?.boneTexture ? [thing.skeleton.boneTexture] : [])]) {
      const real = properties.get(texture).__webglTexture;
      const known = real ? ledger.textures.get(real) : undefined;
      if (real && known && !usedTextures.has(real)) { usedTextures.add(real); add(who, known.bytes, 0); }
    }
  });
  for (const [texture, { bytes, width, height, stack }] of ledger.textures) if (!usedTextures.has(texture)) add(`off the stage, pictures of ${width}x${height}`, bytes, 0, stack);
  for (const [buffer, { bytes, data }] of ledger.buffers) if (!usedBuffers.has(buffer)) add(`off the stage, shapes, ${data?.deref() ? "their numbers still kept in the page" : "their numbers let go"}`, 0, bytes);
  for (const { bytes, width, height, samples, stack } of ledger.targets) add(`hidden behind targets of ${width}x${height}${samples ? `, ${samples} samples a pixel` : ", depth"}`, 0, bytes, stack);
  return [...owners.values()].sort((one, two) => two.textures + two.buffers - one.textures - one.buffers);
}

const size = (bytes: number): string => (bytes / 1_048_576).toFixed(1);
export const ownerLine = ({ who, textures, buffers, pieces }: Owner): string => `${size(textures + buffers)} MB in ${pieces}: ${who}`;

/** Needs `GRAPHICS` in the page and a build with the stage's test handle: the development server or the preview. File names need the first. */
export async function ownersOf(page: Page, depth = 3): Promise<Owner[]> {
  const owners = await page.evaluate(ownersIn, depth).catch((): Owner[] => []);
  return Promise.all(owners.map(async ({ stack, ...owner }) => {
    const made = stack ? await trail(stack, 3) : [];
    return made.length ? { ...owner, who: `${owner.who}: ${made.join(" < ")}` } : owner;
  }));
}
