import type { Card } from "./card";
import { black, bone, graphite, scratch, silver, smoke, truss, tube, type Inks } from "./press";

/** The roof slopes away from the window. A belt of clerestory dust catches a little daylight. */
function timber(c: Card): void {
  c.quad(0x35312b,.56,[-13.9,.5],[-4.62,.51],[-1.71,10.53],[-13.9,12.49]);
  c.quad(0x36322b,.54,[4.56,.51],[14.47,.51],[14.47,10.53],[2.16,10.56]);
  c.quad(0x292620,.49,[-4.34,8.11],[7.52,6.78],[7.94,11.39],[-3.61,11.67]);
  c.quad(0x544935,.58,[-3.6,10.49],[14.42,5.44],[14.45,10.91],[-3.59,12.52]);
  for (let i=0;i<12;i++) {
    const x=-3.37+i*1.394, y=12.58-i*.147;
    c.line(black,.35,x,y-1.8,x+2.36,y+.24,.162,.086);
    c.line(0x7c6a4f,.57,x+.12,y-1.74,x+2.48,y+.25,.031,.019);
  }
  for (let i=0;i<7;i++) {
    const x=-2.84+i*2.51,y=9.79-i*.44;
    c.line(0x181716,.19,x,y+.35,x+.61,y-2.31,.63,.31);
    c.line(0x615d4f,.51,x-.15,y+.59,x+.44,y-2.17,.069,.024);
    c.line(black,.13,x+.62,y-2.27,x+2.47,y-.34,.31,.18);
    c.line(0x756c56,.49,x+.48,y-2.14,x+2.46,y-.24,.063,.02);
  }
  c.line(black,.16,-3.68,10.31,14.52,7.08,.67,.5);
  c.line(0xa18863,.54,-3.68,10.58,14.52,7.26,.098,.042);
  c.line(black,.24,-3.6,7.85,14.56,4.69,.23,.14);
  c.line(0x544d3d,.46,-3.57,7.97,14.54,4.78,.053,.021);
  for(const [x,y] of [[4.43,6.53],[11.07,5.48]] as const) {
    tube(c,x,y+.28,x,y+2.15,.043,smoke);
    c.line(black,.23,x-.073,y+.36,x+.073,y+.36,.24);
    c.quad(black,0,[x-.53,y],[x+.48,y],[x+.15,y+.38],[x-.17,y+.38]);
    c.line(0x8c775b,.51,x-.49,y+.046,x-.18,y+.36,.058,.12);
    c.oval(0xad9161,.62,x,y,.431,.074,9);
  }
}

function clerestory(c: Card): void {
  c.box(0x34302a,.54,-12.9,2.28,9.53,10.25);
  c.box(black,.01,-12.62,2.44,9.16,9.89);
  for(let j=0;j<4;j++) for(let i=0;i<6;i++) {
    const x=-12.44+i*1.494,y=2.59+j*2.41;
    const blocked=i===3 && j===2;
    const ink=blocked ? smoke : i+j<4 ? 0xeac779 : 0xf4d791;
    c.box(ink,.24+.062*i+c.roll()*.24,x,y,1.358,2.249);
    if (j===1 && i===1) {
      c.quad(0xa18957,.43,[x,y],[x+1.35,y],[x+1.35,y+1.08],[x,y+.73]);
      c.line(black,0,x-.07,y+.76,x+1.44,y+1.14,.085);
    }
    c.line(silver,.41,x-.042,y-.05,x+1.4,y-.05,.053);
    c.line(0xd3ab59,.41,x+1.39,y,x+1.39,y+2.28,.039);
    if (blocked) c.quad(0xc59652,.56,[x-.08,y+.26],[x+1.46,y+.03],[x+1.43,y+1.7],[x-.11,y+1.91]);
    if (j===0) c.cut(smoke,.68,x,y,x+1.35,y,x+1.35,y+.18,x,y+.24+c.roll()*.54);
    if (c.roll()<.48) scratch(c,x+.23,y+.27,.53,1.22,bone);
  }
  for(const x of [-12.53,-8.08,-3.5]) c.box(black,0,x-.08,2.4,.19,9.95);
  c.box(smoke,.16,-12.98,2.32,9.77,.13);
  c.fray(-12.99,-3.24,()=>2.43,.056);
  for (let i=0;i<4;i++) {
    const x=-12.34+i*1.507;
    c.quad(i===2?0xf2bd59:0xc49040,.46+i*.037,[x,2.32],[x+1.34,2.32],[x+5.27,.16],[x+3.83,.16]);
    if (i===2) continue;
    c.line(bone,.38,x+.07,2.32,x+3.92,.18,.034,.012);
  }
  c.loose=-.18;
  for(let i=0;i<68;i++) {
    const x=-10+c.roll()*7,y=.31+c.roll()*1.76;
    c.box(bone,.27,x,y,.012+c.roll()*.026,.015+c.roll()*.028);
  }
  c.loose=0;
}

function ball(c: Card,x: number,y: number,r: number): void {
  c.oval(black,0,x,y,r+.028,r+.022,14);
  c.oval(0x9f481b,.48,x,y,r,r,14);
  c.oval(0xed852b,.22,x-r*.2,y+r*.2,r*.74,r*.72);
  c.line(bone,.32,x-r*.74,y+r*.33,x-.31*r,y+r*.71,.027,.003);
  for(const offset of [-.68,0,.68]) {
    for(let i=-3;i<3;i++) {
      const u=(k:number): number => r*k*(offset===0?.33:.242);
      const v=(k:number): number => offset*(r*.58+u(k)*u(k)/r*.85)+u(k)*.28;
      c.line(black,0,x+v(i),y+u(i),x+v(i+1),y+u(i+1),.021,.026);
    }
  }
  c.line(black,0,x-r*.96,y+r*.26,x+r*.96,y-r*.26,.028);
}

function rack(c: Card,x: number): void {
  for(const a of [x+.08,x+1.95]) {
    c.oval(black,0,a,.11,.114,.11);
    c.oval(smoke,.3,a,.11,.049,.05);
    tube(c,a,.18,a,1.55,.064);
  }
  for(let i=0;i<2;i++) {
    const y=.29+i*.68;
    for(let j=0;j<3;j++) if(i===0||j!==1) ball(c,x+.4+j*.62,y+.27,.28+c.roll()*.022);
    tube(c,x,y,x+2.04,y+.018,.085);
    tube(c,x,y+.22,x+2.07,y+.21,.041,smoke);
  }
}

function mop(c: Card,x: number,p: Inks): void {
  for(const dx of [-.37,.37]) {
    c.oval(black,0,x+dx,.11,.117,.1);
    c.oval(silver,.42,x+dx-.011,.12,.053,.05);
  }
  c.quad(black,.17,[x-.43,.18],[x+.44,.18],[x+.57,.93],[x-.56,.93]);
  c.quad(p.a,.48,[x-.39,.23],[x+.37,.23],[x+.51,.88],[x-.5,.88]);
  c.quad(0x80622a,.62,[x+.19,.23],[x+.38,.23],[x+.52,.91],[x+.28,.9]);
  c.oval(black,.1,x,.9,.57,.093);
  c.line(bone,.36,x-.57,.885,x+.47,.86,.044);
  tube(c,x+.11,.84,x-.52,2.79,.066,bone);
  for(let i=0;i<15;i++) {
    const u=x-.37+i*.026;
    c.line(0xc3af90,.31+c.roll()*.35,u,.991,u-.1*c.roll(),.73-c.roll()*.25,.048,.009);
  }
  c.oval(black,.36,x-.19,1.003,.184,.056);
  c.line(black,0,x-.46,2.55,x-.56,2.85,.104);
  c.box(black,.16,x+.1,.85,.38,.39);
  for(let i=0;i<4;i++) c.line(p.a,.32,x+.14+i*.08,.88,x+.18+i*.08,1.18,.051);
  c.line(silver,.3,x+.11,1.22,x+.49,1.2,.049);
  c.line(black,0,x-.51,.82,x-.34,.57,.026);
  c.line(black,0,x-.34,.57,x+.37,.8,.036);
}

function rope(c: Card, x: number): void {
  tube(c,x,1.6,x+.44,12.91,.102,0xba9565);
  for (let i=0;i<51;i++) {
    const y=i*.19+1.56,u=x+i*.0075;
    c.line(0xba986a,.32,u-.043,y,u+.05,y+.061,.041,.083);
  }
  c.oval(black,.1,x,1.41,.13,.22);
  for(let i=0;i<9;i++) c.line(silver,.35,x-.069+c.roll()*.13,1.33,x-.14+c.roll()*.28,.92+c.roll()*.23,.023,.008);
  c.line(0xbc9065,.41,x-.12,1.47,x+.14,1.38,.096);
}

export function* sunday(c: Card,p: Inks): Generator<void> {
  if(c.name==="wall") {
    timber(c);
    yield;
    c.pocket=[-.59,.09,.433];
    clerestory(c);
    c.pocket=[0,0,1];
    yield;
    truss(c,-14.5,12.72,14.4,13.26,.72);
    for(const x of [4.3,8.6,12.9]) {
      c.line(graphite,.25,x,0,x+.06,13.16,.32);
      c.line(smoke,.6,x-.12,2,x-.1,13.16,.037);
    }
    c.line(smoke,.37,2.1,4.31,14.6,4.48,.079);
    c.line(p.b,.69,2.1,4.08,14.6,4.32,.17);
    c.box(black,.28,9.5,0,2.81,3.96);
    c.box(0x25413b,.48,9.68,.02,2.47,3.7);
    c.line(black,.22,10.89,0,10.89,3.74,.083);
    c.box(silver,.51,9.82,1.6,2.14,.064);
    c.box(0x856d43,.43,10.16,2.56,1.38,.81);
    c.line(black,.12,10.93,.01,10.93,3.74,.072);
    c.line(silver,.56,9.59,.02,9.59,3.75,.053);
    c.line(silver,.61,9.59,3.75,12.25,3.75,.092);
    c.line(0xcba365,.63,10.89,.09,10.89,1.42,.036,.009);
  }
  if(c.name==="back") {
    c.hinge(-6.91,.91);
    for (let i=0;i<5;i++) {
      const x=2.07+i*1.44;
      c.box(black,.06,x,0,1.43,2.55);
      c.box(0x14504d,.55,x+.052,.038,1.34,2.39);
      c.fray(x+.02,x+1.39,()=>2.5,.021,0x797366);
      c.line(p.b,.49,x+.068,.23,x+.08,2.45,.028);
      c.line(silver,.52,x+.07,2.47,x+1.31,2.47,.031);
      if(i%3===1) scratch(c,x+.21,.94,.44,-.44,smoke);
    }
    c.hinge(-6.31,.51);
    rope(c,5.65);
  }
  if(c.name==="middle") {
    c.hinge(-4.06,.32);
    for(const x of [7.74,8.05]) {
      c.quad(0x56432f,.43,[x,0],[x+.96,.03],[x+1.29,2.47],[x+.31,2.56]);
      tube(c,x+.14,.27,x+1.07,2.26,.065);
      tube(c,x+.94,.25,x+.37,2.34,.062);
    }
  }
  if(c.name==="front") {
    c.hinge(-3.82,.11);
    c.foot(-4.18,2.06,.21);
    c.foot(2.29,1.18,.22);
    c.loose=-.082;
    for (let i=0;i<28;i++) c.box(bone,.22,-3.99+c.roll()*1.72,1.56+c.roll()*.87,.026,.024);
    c.hinge(-3.82,.11);
    rack(c,-4.06);
    mop(c,2.85,p);
    // A practice towel folded over the empty end of the bench.
    c.hinge(-4.31,.08);
    c.quad(black,0,[6.28,.29],[6.92,.18],[7.02,.9],[6.35,.87]);
    c.quad(0xa79c84,.34,[6.29,.34],[6.84,.25],[6.98,.92],[6.33,.92]);
    c.line(0x4a483b,.46,6.61,.89,6.43,.32,.045,.13);
    c.line(p.b,.23,6.29,.49,6.86,.39,.089,.073);
    c.fray(6.3,6.84,x=>.34-.17*(x-6.3),-.027);
  }
  if(c.name==="sides") {
    c.hinge(-1,.34,-10.06,-1.43);
    ball(c,-2.8,.31,.31);
  }
}
