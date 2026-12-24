import type { StageContext } from "@/collage/contract/engine";
import { Leaf } from "@/collage/world/book/leaf";
import { createSpread, type Spread } from "@/collage/world/book/spread";
import { shadeOf } from "@/collage/world/print/shade";

/** One page of the magazine with everything on it, open and standing, without the book around it: the hoop in its place. */
export function openPage(stage: StageContext): Spread {
  const page = createSpread(stage, shadeOf(stage), "lab");
  page.root.visible = true;
  page.against(new Leaf().upright());
  page.walled(true);
  page.standing(true);
  page.rise(1, 1, 1);
  return page;
}
