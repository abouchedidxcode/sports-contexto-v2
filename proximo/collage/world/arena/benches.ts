import { HIDDEN, seatsFor } from "../stands";
import type { Card } from "./card";
import { black, graphite, silver, smoke, type Inks } from "./press";

export function* benches(c: Card, round: number, inks: Inks): Generator<void> {
  let count = 0;
  for (const row of seatsFor(round)) {
    const layer = row.side !== "back" ? "sides" : row.beat === 0 ? "front" : row.beat > .55 ? "back" : "middle";
    if (c.name !== layer) continue;
    const [from,to] = row.side === "back" ? [row.from,row.to] : [row.to,row.from];
    const [x,y,z] = from;
    const dx = to[0]-x, dz = to[2]-z, width = Math.hypot(dx,dz);
    c.hinge(z+.12*dx/width,row.beat,x-.12*dz/width,Math.atan2(dz,dx));
    const h = y+HIDDEN;
    if (row.beat===0 && (z < -3.73 || row.side!=="back")) c.foot(0,width,row.side==="back" ? Math.min(.36,-z-3.72) : .05);
    c.box(black,.2,0,0,width,h);
    c.box(graphite,.53,0,h-.38,width,.34);
    c.box(smoke,.7,0,h-.145,width,.125);
    c.box(black,0,0,h-.094,width,.063);
    c.line(silver,.48,0,h-.018,width,h-.018,.032,.022);
    if (round===1 || round===5) {
      c.box(round===1 ? 0x865337 : 0x705038,.44,0,h-.28,width,.22);
      c.line(0xcba170,.39,0,h-.041,width,h-.031,.055,.04);
      for(let i=.1;i<width-.12;i+=1.37) {
        c.line(black,.18,i,0,i+.03,h-.31,.13);
        c.box(silver,.44,i-.013,h-.16,.034,.039);
        c.line(smoke,.37,i+.12,h-.19,i+.73,h-.205,.015,.002);
      }
    } else if (round===2) {
      c.box(0x473932,.56,0,.04,width,h-.13);
      for (let i=0;i<width-.46;i+=.62) {
        c.line(black,0,i,.11,i+.015,h-.095,.043);
        c.line(0xaf705d,.61,i+.08,h-.13,i+.52,h-.13,.045);
      }
      c.fray(0,width,()=>h-.051,.021,0xb49773);
    } else if (row.beat===0 && y<1) {
      if (round===7 && row.side==="back") {
        c.box(inks.a,.3,0,.07,width,h-.17);
        const s = x>0 ? 1 : -1, origin = x>0 ? 0 : width;
        for (const end of [-1,1]) {
          const edge = .452+end*.34;
          for (const start of [.33,.88,2.34,5.17]) {
            c.cut(inks.b,.24,origin,.452,origin+s*start,edge,origin+s*start*1.66,edge);
          }
          c.line(black,0,0,edge,width,edge,.045,.027);
        }
        c.line(inks.b,.37,origin,.452,origin+s*width,.46,.011,.309);
        for (let i=1.2; i<width; i+=2.1) {
          c.box(black,.27,i,.067,.034,h-.175);
          c.box(silver,.4,i-.07,.72,.038,.039);
        }
      } else c.box(inks.b,.58,0,.06,width,h-.17);
      c.fray(0,width,()=>h-.056,.03);
    }
    if (++count % 4 === 0) yield;
  }
}
