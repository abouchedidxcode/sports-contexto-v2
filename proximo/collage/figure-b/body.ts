import type { Look, Rig } from "../contract/figure";
import { girthOf } from "../moves/bones";
import { limb } from "./anatomy";
import { hand } from "./hands";
import { jersey } from "./jersey";
import { frame, Loft, rotate, Surface, v } from "./loft";
import { sneaker } from "./shoes";
import { lengths, shorts } from "./shorts";

export function body(mesh: Loft, rig: Rig, look: Look): void {
  mesh.clear();
  const { at, bones, turn } = rig;
  const g=girthOf(bones);
  jersey(mesh,rig,look,g);
  shorts(mesh,rig,look.cut,g);
  for (const side of ["L","R"] as const) {
    limb(mesh,rig,side,g,true);
    limb(mesh,rig,side,g,false,lengths[look.cut][0]);
    hand(mesh,rig,side,g.wrist);
    const knee=v(at[`knee${side}`]), ankle=v(at[`ankle${side}`]);
    const axes=frame(knee,ankle,rotate(turn[`knee${side}`],0,0,1));
    mesh.begin(22,Surface.Sock);
    for(const [t,r] of [[.62,1.15],[.628,1.39],[.65,1.38],[.72,1.228],[.84,1.11],[.89,1.16],[.9,1.12],[.94,1.1],[1.16,1.07]] as const) {
      mesh.ring(knee.clone().lerp(ankle,t),axes,g.ankle*r,g.ankle*r*1.13,t);
    }
    mesh.end();
    sneaker(mesh,rig,side,look.cut);
  }
  mesh.finish();
}
