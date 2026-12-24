import type { Card } from "./card";
import { black, bone, graphite, silver, smoke, tube, type Inks } from "./press";
import { aerial, disc, tank } from "./sky";

/** The mills at the far end of the block. The afternoon sun grazes only the right cheeks of the chimneys. */
function brick(c: Card): void {
  c.quad(0x472426,.72,[-14.11,3.28],[-2.16,3.27],[-2.79,6.28],[-14.11,9.33]);
  for (const [x,y,w] of [[-14.46,9.36,4.26],[-10.32,7.86,3.74],[-7.05,8.75,4.82],[-3.08,7.52,1.01],[10.81,6.3,3.47]] as const) {
    c.box(0x48282a,.38,x,.23,w,y-.23);
    c.line(black,.31,x-.05,y,x+w+.12,y+.03,.14);
    c.line(0xa34f38,.5,x+w-.035,2.19,x+w-.02,y+.05,.093);
    for(let j=0;j<4;j++) {
      const u=x+.18+w*j*.225;
      c.box(0x191518,.31,u,y-.89,w*.162,.53);
      c.line(0x884934,.61,u,y-.91,u+w*.15,y-.91,.062);
    }
    for(let i=0;i<7;i++) {
      const u=x+w*(.23+.19*Math.sin(i*1.71)),v=y-.19*i-.08;
      c.line(0x965b4c,.7,u,v,u+.54,v+.01,.093,.047);
    }
  }
  for(const [x,h] of [[-9.63,11.18],[-8.54,10.67],[-3.66,9.97],[12.24,8.56]] as const) {
    c.line(0x321e20,.3,x,6.14,x+.016,h,.74,.49);
    c.line(0x9d5840,.51,x+.26,6.42,x+.19,h,.095,.034);
    c.box(black,.1,x-.33,h-.19,.67,.17);
    c.line(smoke,.47,x-.29,h,x+.31,h,.044);
    for(let i=0;i<3;i++) c.box(0x542e27,.33,x-.22,h-.38-i*.22,.41,.114);
  }
}

function stoop(c: Card,x: number,h: number,body: number,lit: number): void {
  c.box(black,.2,x,.04,3,h);
  c.box(body,.55,x+.066,.1,2.77,h-.1);
  c.box(black,0,x-.035,h-.08,3.09,.25);
  c.line(silver,.44,x-.05,h+.17,x+3.07,h+.17,.06);
  c.box(body,.3,x+.41,h+.15,.51,.53);
  c.box(black,.4,x+.34,h+.62,.67,.13);
  for(let i=0;i<10;i++) {
    c.line(graphite,.18,x+.08+i*.3,h-.08,x+.08+i*.3,h-.29,.13);
  }
  for(let i=0;i<3;i++) for(let y=h-1.48;y>.56;y-=1.44) {
    const a=x+.23+i*.86;
    c.box(black,.19,a,y,.59,1);
    if (c.roll()>.34) c.box(c.roll()>.51?lit:smoke,.48+c.roll()*.35,a+.049,y+.05,.485,.81);
    c.box(black,.14,a+.27,y,.044,.95);
    c.line(black,.13,a,y+.51,a+.57,y+.51,.079);
    c.line(0x8b7361,.37,a-.07,y,a+.69,y,.059,.092);
    if (c.roll()>.46) c.box(graphite,.56,a,y+.82,.6,.22);
  }
  c.box(black,.03,x+.97,0,.99,2.17);
  for(let i=0;i<5;i++) {
    c.line(smoke,.51,x+1.07-i*.09,.89-i*.17,x+1.83-i*.09,.89-i*.17,.081);
  }
  for(const u of [.98,1.96]) {
    tube(c,x+u-.41,.36,x+u,1.53,.06);
    tube(c,x+u,1.51,x+u+.42,1.51,.07);
  }
}

function washing(c: Card,a: number,b: number,y: number,p: Inks): void {
  const at=(t:number): number=> y-.92*4*t*(1-t)+.3*t;
  for(let i=0;i<17;i++) {
    const t=i/17,x=a+(b-a)*t,v=at(t);
    c.line(0x8d7b65,.41,x,v,x+(b-a)/17,at(t+1/17),.027);
    if (!(y>5 ? [1,3,6,7,9,12,14] : [2,5,9,14]).includes(i)) continue;
    const h=.46+c.roll()*.46,w=(b-a)*.043;
    c.loose=.039;
    const ink=i%3===0?p.b:i%3===1?0xc98f80:p.a;
    c.quad(ink,.56,[x,v],[x+w,v+.03],[x+w+.12,v-h],[x+.04,v-h-.07]);
    c.line(black,.4,x+.03,v,x+.13,v-h,.06,.015);
    c.line(bone,.37,x,v+.05,x,v-.11,.042);
    if (i%2) c.line(ink,.59,x-w*.39,v-.15,x+w*1.44,v-.12,.25,.22);
    c.loose=0;
  }
}

/** The near end of a clothesline, a team shirt and a single striped sock. */
function lineEnd(c: Card,p: Inks): void {
  c.pocket=[5.8,-1.12,-1];
  tube(c,-2.19,.04,-2.25,3.23,.069,smoke);
  const line=(x:number): number => 3.09+(x+2.25)*.39+.082*(x+2.25)**2;
  for(let i=0;i<11;i++) {
    const x=-2.25-.31*i;
    c.line(black,0,x,line(x),x-.31,line(x-.31),.043);
    c.line(silver,.34,x,line(x)+.012,x-.31,line(x-.31)+.012,.016);
  }
  c.loose=.06;
  c.quad(black,0,[-3.44,2.79],[-2.91,2.87],[-2.71,1.99],[-3.36,1.9]);
  c.quad(p.b,.44,[-3.47,2.83],[-2.93,2.87],[-2.76,2.07],[-3.39,1.97]);
  c.quad(p.b,.29,[-3.46,2.83],[-3.71,2.54],[-3.56,2.37],[-3.32,2.59]);
  c.quad(p.b,.4,[-2.96,2.88],[-2.66,2.75],[-2.72,2.54],[-3.04,2.61]);
  c.line(black,.31,-3.46,2.6,-3.32,2.04,.092,.012);
  c.line(bone,.21,-3.34,2.09,-2.79,2.16,.044);
  c.oval(black,.15,-3.23,2.82,.113,.077,8);
  c.line(bone,.4,-2.52,2.99,-2.5,2.43,.174,.132);
  c.line(bone,.37,-2.56,2.45,-2.32,2.48,.142,.11);
  for(let i=0;i<2;i++) c.line(p.a,.18,-2.61,2.92-i*.08,-2.44,2.94-i*.08,.036);
  c.loose=0;
  for(const x of [-3.45,-2.94,-2.55]) c.line(bone,.27,x,line(x)+.064,x+.038,line(x)-.147,.038,.052);
  tube(c,-5.66,.03,-5.66,line(-5.66)+.06,.086,smoke);
  c.pocket=[0,0,1];
}

/** Clip both directions of the mesh to a missing diamond and pull its cut ends loose. */
function fence(c: Card,s: number,h: number): void {
  const l=2.07,r=12.06;
  const hx=s<0?3.44:8.83,hy=s<0?1.94:.93;
  for(const sign of [-1,1]) for(let j=-11;j<=29;j++) {
    const x=l+j*.374;
    const low=Math.max(l,Math.min(x,x+h*sign*.73)),high=Math.min(r,Math.max(x,x+h*sign*.73));
    if(high<=low) continue;
    const at=(u: number): number=>(u-x)/(.73*sign);
    const closest=(hx+hy*sign/.73+x/.73**2)/(1+1/.73**2);
    const gap=.73**2-(closest-hx)**2-(at(closest)-hy)**2;
    const wire=(a: number,b: number,kink=0): void=>{
      if(b<=a) return;
      c.line(sign>0 ? 0x948777 : 0x65574c,.37,s*a,at(a),s*b,at(b)+kink,.019,.025);
    };
    if (gap<=0) wire(low,high);
    else {
      const edge=Math.sqrt(gap/(1+1/.73**2));
      wire(low,Math.min(high,closest-edge),-.13*c.roll());
      wire(Math.max(low,closest+edge),high);
    }
  }
  for (let i=0;i<14;i++) {
    const a=i*.45;
    const x=s*(hx+.73*Math.cos(a)),y=hy+.73*Math.sin(a);
    c.line(0xaa9685,.37,x,y,s*(hx+.73*Math.cos(a+.45)),hy+.73*Math.sin(a+.45),.029,.019);
    c.line(silver,.22,x,y,x+.11*Math.sin(a),y-.09*Math.cos(a),.027,.009);
  }
  for(const x of [l,5.64,8.11,r]) {
    tube(c,s*x,.02,s*x,h+.11,.089);
    c.oval(black,.1,x*s,h+.17,.085,.077,7);
  }
  tube(c,l*s,h,r*s,h+.012,.081);
}

function lamp(c: Card,x: number): void {
  tube(c,x,0,x-.2,2.63,.132);
  tube(c,x-.2,2.61,x-.56,3.07,.127);
  tube(c,x-.56,3.07,x-1.05,3.06,.095);
  c.line(black,.08,x-.23,2.47,x-.86,3.04,.05);
  c.oval(black,0,x-1.09,2.87,.43,.204,9);
  c.oval(bone,.24,x-1.08,2.8,.31,.106,8);
  c.cut(graphite,.24,x-1.57,2.84,x-1.27,3.13,x-.92,3.12,x-.61,2.91);
  c.line(silver,.32,x-1.57,2.86,x-.62,2.93,.041);
  c.box(black,0,x-.22,0,.42,.74);
  c.line(smoke,.41,x-.16,.04,x-.17,.68,.052);
}

export function* sherbet(c: Card,p: Inks): Generator<void> {
  if(c.name==="wall") {
    brick(c);
    yield;
    c.pocket=[.71,.12,.642];
    disc(c,6.76,5.36,4.69,p.a,.31,0xf3a18a);
    for(let i=0;i<7;i++) {
      const y=3.41+i*.32;
      c.line(0x5d2531,.34,2.55,y,10.6,y-.28,.19-i*.02,.018);
      c.line(0xf68776,.32,2.63,y+.085,7.41,y-.053,.046,.009);
    }
    c.pocket=[0,0,1];
    c.line(black,.18,2.34,4.7,11.7,4.22,.037,.051);
    c.line(black,.12,2.34,4.68,2.29,.7,.049);
    for(const x of [4.1,4.71,5.98]) {
      const y=4.7-.051*(x-2.34);
      c.line(black,0,x,y,x-.036,y+.18,.028);
      c.oval(black,0,x,y+.21,.19,.129,8);
      c.oval(black,0,x-.12,y+.35,.085,.088,7);
      c.cut(black,0,x-.17,y+.38,x-.28,y+.32,x-.15,y+.32);
      c.line(black,0,x+.07,y+.22,x+.33,y+.11,.134,.038);
    }
    yield;
    for(const [x,h] of [[-14.44,7.3],[-11.45,5.92],[-8.46,6.58],[-5.47,5.03],[8.48,2.86],[11.46,4.51]] as const) {
      stoop(c,x,h,x<-9 ? 0x5b3932 : 0x7f3728,p.b);
      if (h>6) aerial(c,x+2.43,h,.83);
    }
    c.box(0x36272a,.51,-10.88,6.02,1.36,.86);
    c.box(black,.12,-11.05,6.78,1.78,.19);
    aerial(c,-10.21,6.61,1.21);
  }
  if(c.name==="back") {
    c.hinge(-6.91,.87);
    washing(c,-12.53,-2.34,6.89,p);
    washing(c,-10.65,-2.36,3.4,p);
    tube(c,-2.31,.09,-2.35,7.3,.077);
    tube(c,-12.98,.12,-12.54,7.19,.084);
    tank(c,8.51,1.9,.71,0x96522d);
    c.box(black,.2,6.29,.07,3.42,1.94);
    c.line(smoke,.57,6.23,2.03,9.85,2.03,.072);
    for(let i=0;i<6;i++) c.box(i%3===2?p.a:smoke,.69,6.43+.54*i,1.1,.29,.59);
  }
  if(c.name==="middle") {
    c.hinge(-5.46,.56);
    for(const s of [-1,1]) {
      fence(c,s,s<0?3.34:2.09);
      yield;
    }
  }
  if(c.name==="front") {
    c.hinge(-3.97,.03);
    c.foot(-6.76,4.22,.26);
    c.foot(3.58,.62,.22);
    lamp(c,3.89);
    lineEnd(c,p);
    for(const x of [-6.42,-3.01]) {
      tube(c,x,.05,x-.16,1.13,.106,smoke);
      tube(c,x-.04,.54,x+.16,0,.094);
    }
    for(let i=0;i<4;i++) {
      const y=.49+i*.205;
      if(i===2) continue;
      c.line(black,0,-6.97,y,-2.43,y-.011,.21,.213);
      c.line(0x975534,.38,-6.95,y+.016,-2.45,y,.159,.147);
      c.line(0xc79079,.5,-6.96,y+.09,-2.47,y+.08,.022,.014);
      for (const x of [-6.41,-3.12]) c.oval(black,.1,x,y,.032,.031,6);
    }
  }
}
