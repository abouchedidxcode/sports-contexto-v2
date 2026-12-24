import type { Look, Rig } from "../contract/figure";
import { girthOf } from "../moves/bones";
import { limb } from "./anatomy";
import { socks, tape } from "./gear";
import { hand } from "./hands";
import { jersey } from "./jersey";
import type { Loft } from "./loft";
import { sneaker } from "./shoes";
import { lengths, shorts } from "./shorts";

export function body(mesh: Loft, rig: Rig, look: Look): void {
  mesh.clear();
  const g = girthOf(rig.bones);
  jersey(mesh, rig, look, g);
  shorts(mesh, rig, look.cut, g);
  for (const side of ["L", "R"] as const) {
    const sleeve = side === look.hand && look.gear.includes("armSleeve");
    limb(mesh, rig, side, g, true, 0, sleeve);
    limb(mesh, rig, side, g, false, lengths[look.cut][0], false);
    hand(mesh, rig, side, g.wrist);
    if (look.gear.includes("wristbands")) tape(mesh, rig, side, g);
    socks(mesh, rig, side, look, g);
    sneaker(mesh, rig, side, look.cut);
  }
  mesh.finish();
}
