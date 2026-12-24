import type { Card } from "./card";

export const black = 0x100f0f, graphite = 0x292625, smoke = 0x665e53, silver = 0xa99e89, bone = 0xe0ccb0;
export interface Inks { a: number; b: number }
export type Place = (c: Card, inks: Inks) => Generator<void>;

/** A tapering scuff. Both the exposed stock and the broken tail catch the light. */
export function scratch(c: Card, x: number, y: number, length: number, slope: number, tint = silver): void {
  c.line(tint,.27,x,y,x+length,y+length*slope,.003,.027);
  c.line(tint,.38,x+length,y+length*slope,x+length*1.3,y+length*1.36*slope,.032,.001);
}

export function tube(c: Card, x: number, y: number, u: number, v: number, w: number, light = silver): void {
  c.line(black,0,x+.012,y-.02,u+.012,v-.02,w*1.6,w*1.45);
  c.line(smoke,.34,x,y,u,v,w,w*.94);
  c.line(light,.13,x-w*.23,y+w*.22,u-w*.23,v+w*.22,w*.32,w*.18);
}

export function truss(c: Card, x: number, y: number, end: number, high: number, thick: number): void {
  const count = Math.ceil(Math.abs(end-x)/.96);
  const dx = (end-x)/count, dy = (high-y)/count;
  for (let i=0; i<count; i++) {
    const a = x+dx*i, b = y+dy*i;
    c.line(i%3===0 ? smoke : 0x423c36,.54,a,b,a+dx*.48,b+dy*.5+thick,.084);
    c.line(i%4===0 ? 0x857561 : smoke,.61,a+dx*.48,b+dy*.5+thick,a+dx,b+dy,.055,.094);
  }
  c.line(smoke,.5,x,y,end,high,.13);
  c.line(silver,.47,x,y+.046,end,high+.05,.027,.009);
  c.line(0x49443e,.46,x,y+thick,end,high+thick,.123);
}

export function cans(c: Card, x: number, y: number, count: number, size: number, warm: number): void {
  c.line(black,0,x-size*.85,y,x+size*(count*1.45-.6),y,size*1.1);
  for (let k=0; k<count; k++) {
    const u=x+k*1.45*size, v=y-size*(.35+c.roll()*.5);
    c.line(smoke,.6,u-.04,y,u,v,.062);
    c.loose=.022;
    c.oval(black,0,u,v,size*.69,size*.73,8);
    c.oval(0x746b5c,.24,u-.02,v+.03,size*.53,size*.57,8);
    c.oval(black,0,u,v-.026,size*.53,size*.54,8);
    c.oval(c.roll()<.17 ? graphite : warm,.28+c.roll()*.4,u-.02,v-.035,size*.4,size*.36,8);
    c.line(bone,.24,u-size*.4,v+size*.16,u+size*.06,v+size*.3,.027,.007);
    c.loose=0;
  }
}
