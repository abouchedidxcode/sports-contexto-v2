import type { BufferGeometry } from "three";
import type { Palette } from "../../contract";
import { PAGE_LENGTH, WING_X } from "../layout";
import { HIDDEN, seatsFor } from "../stands";
import { Card, type Layer } from "./card";

const layers: readonly Layer[] = ["wall","back","middle","front","sides"];

export function* drawSpread(palette: Palette, round: number, low: boolean): Generator<void, BufferGeometry[]> {
  const pages: BufferGeometry[] = [];
  for (const name of layers) {
    if (name === "sides" && low) continue;
    const card = new Card(name,round*31 + layers.indexOf(name));
    if (name === "wall") {
      card.hinge(.016);
      card.box(0,-1,-WING_X,0,2*WING_X,PAGE_LENGTH);
      card.hinge(.045);
    }
    for (const row of seatsFor(round)) {
      const layer = row.side !== "back" ? "sides" : row.beat === 0 ? "front" : row.beat > .55 ? "back" : "middle";
      if (name !== layer) continue;
      const [x,y,z] = row.from;
      const dx = row.to[0]-x, dz = row.to[2]-z;
      const width = Math.hypot(dx,dz);
      card.hinge(z+.12*dx/width,row.beat*.14+(name === "sides" ? .09 : 0),x-.12*dz/width,Math.atan2(dz,dx));
      card.box(0,-1,0,0,width,y+HIDDEN);
      card.box(parseInt(palette.spot2.slice(1),16),.7,0,y+HIDDEN-.09,width,.09);
    }
    yield;
    pages.push(card.finish());
    yield;
  }
  return pages;
}
