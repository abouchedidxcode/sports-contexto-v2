import { DataTexture, RGBAFormat, Vector3, Vector4, type IUniform } from "three";
import { PK } from "../../paper/press/pk";
import { createStock } from "../../paper/press/stock";
import { KEY_LIGHT } from "../../paper";
import type { StageContext } from "../../contract";

/** The paper kit's print for shaders of our own: `glsl` goes at the top of a fragment shader, `uniforms` are shared by reference. */
export interface Shade {
  readonly uniforms: { readonly [name: string]: IUniform };
  readonly glsl: string;
  dispose(): void;
  restore(): void;
}

interface Offers { shade?: { uniforms: Shade["uniforms"]; glsl: string } }

const nothing = (): void => undefined;

/** The real thing when the kit offers it, otherwise the same print without cast shadows. */
export function shadeOf(stage: StageContext): Shade {
  const offered = (stage.paper as Offers).shade;
  if (offered) return { ...offered, dispose: nothing, restore: nothing };
  const stock = createStock(stage.renderer);
  const empty = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat);
  empty.needsUpdate = true;
  return {
    glsl: PK,
    uniforms: {
      pkStock: { value: stock.texture }, pkSun: { value: empty }, pkSunArea: { value: new Vector4(0, 5, 1 / 19, 1) },
      pkSunSlope: { value: new Vector4(KEY_LIGHT.x / KEY_LIGHT.y, KEY_LIGHT.z / KEY_LIGHT.y, 0.17, 6) }, pkToLight: { value: new Vector3().copy(KEY_LIGHT) },
    },
    dispose() { stock.dispose(); empty.dispose(); },
    restore: () => stock.restore(),
  };
}
