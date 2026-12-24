import type { Card } from "./card";
import { black, graphite, silver, smoke, tube } from "./press";

/** Rip a disc into strips parallel to the binding so it still rolls with the page. */
export function disc(c: Card, x: number, y: number, r: number, ink: number, shade: number, edge: number): void {
  let left=x, right=x, h=y-r, lip=.015;
  const bands = 84;
  for(let i=1;i<=bands;i++) {
    const a = Math.PI*i/bands, v=y-r*Math.cos(a), radius=r*Math.sin(a);
    const l=x-radius+(c.roll()-.5)*.082, u=x+radius+(c.roll()-.5)*.12;
    const w=.012+c.roll()**2*.096;
    c.quad(ink,shade+.13*Math.cos(a),[left,h],[right,h],[u,v],[l,v]);
    c.quad(edge,.16,[left-lip,h],[left,h],[l,v],[l-w,v]);
    c.quad(edge,.38,[right,h],[right+lip*.65,h],[u+w*.55,v],[u,v]);
    if(i%5===0) c.line(edge,.26,l-.03,v,l+.09,v+.14,.034,.001);
    h=v;left=l;right=u;lip=w;
  }
}

/** A cedar water tank with a sloped tin roof, iron bands and a ladder. */
export function tank(c: Card, x: number, y: number, r: number, light: number): void {
  const stick=(ink: number, shade: number, a: number,b: number,u: number,v: number,w: number): void =>
    c.line(ink,shade,x+r*a,y+r*b,x+r*u,y+r*v,r*w);
  for (const s of [-1,1]) {
    stick(black,0,s*.94,0,s*.68,1.83,.23);
    stick(smoke,.38,s*.96,0,s*.72,1.83,.068);
    stick(black,0,-s*.81,.21,s*.72,1.66,.13);
    stick(silver,.32,-s*.81,.25,s*.72,1.7,.035);
  }
  stick(graphite,.2,.07,0,.07,1.98,.19);
  stick(black,0,-1.18,1.58,1.28,1.58,.27);
  stick(smoke,.18,-1.12,1.66,1.26,1.66,.085);
  c.box(black,0,x-r,y+r*1.7,2*r,2.36*r);
  c.oval(black,0,x,y+1.76*r,r,.18*r,14);
  for(let i=0;i<9;i++) {
    const t=i/8, u=-.94+t*1.37;
    stick(i<3?light:smoke,.25+.6*t,u,1.82-.13*t,u+.024,3.96,.14);
    stick(i<4?silver:graphite,.34,u-.065,1.86,u-.049,3.92,.017);
  }
  for(let i=0;i<4;i++) {
    const h=1.9+i*.59;
    stick(black,0,-1.03,h,1.02,h-.05,.109);
    stick(silver,.28,-1.03,h+.031,-.28,h+.004,.032);
  }
  c.cut(black,0,x-r*1.21,y+r*3.91,x-r*.04,y+r*4.78,x+r*1.18,y+r*3.94);
  c.cut(light,.42,x-r*1.09,y+r*3.99,x-r*.042,y+r*4.74,x-r*.25,y+r*4.01);
  stick(black,0,-.04,4.59,-.04,4.91,.1);
  stick(silver,.25,-1.17,3.97,1.13,4.01,.045);
  for(const a of [.84,1.17]) stick(smoke,.26,a,1.58,a,4.22,.04);
  for(let i=0;i<10;i++) stick(silver,.39,.85,1.71+i*.26,1.18,1.71+i*.26,.033);
}

export function aerial(c: Card, x: number, y: number, r: number): void {
  tube(c,x,y,x-.08*r,y+1.7*r,.041,smoke);
  for(let i=0;i<4;i++) {
    const dx=r*(.6-.094*i);
    c.line(black,0,x-dx,y+r*(.76+i*.25),x+dx,y+r*(.81+i*.25),.049);
  }
}
