import { HIDDEN, seatsFor } from "../stands";
import type { Card } from "./card";
import { black, graphite, silver, smoke, type Inks } from "./press";

export function* benches(c: Card, round: number, inks: Inks): Generator<void> {
  for (const row of seatsFor(round)) {
    const layer = row.side !== "back" ? "sides" : row.beat === 0 ? "front" : row.beat > .55 ? "back" : "middle";
    if (c.name !== layer) continue;
    const [from,to] = row.side === "back" ? [row.from,row.to] : [row.to,row.from];
    const [x,y,z] = from;
    const dx = to[0]-x, dz = to[2]-z, width = Math.hypot(dx,dz);
    c.hinge(z+.12*dx/width,row.beat,x-.12*dz/width,Math.atan2(dz,dx));
    const h = y+HIDDEN;
    c.box(black,.2,0,0,width,h-.03);
    c.box(graphite,.53,0,h-.38,width,.34);
    c.box(smoke,.7,0,h-.145,width,.125);
    c.box(black,0,0,h-.094,width,.063);
    c.line(silver,.48,0,h-.018,width,h-.018,.032,.022);
    if (row.beat===0) {
      c.box(inks.b,.58,0,.06,width,h-.17);
      c.fray(0,width,()=>h-.056,.03);
    }
    yield;
  }
}
