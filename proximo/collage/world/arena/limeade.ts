import type { Card } from "./card";
import { black, bone, graphite, scratch, silver, smoke, truss, tube, type Inks } from "./press";

/** Triangle cut from the same sheet as its two tails. The folded half gets a heavier screen. */
function pennant(c: Card,x: number,y: number,u: number,v: number,w: number,ink: number,edge: number): void {
  const len=Math.hypot(u-x,v-y),a=(y-v)*w/len,b=(u-x)*w/len;
  c.line(black,.11,x+.059,y-.1,u+.059,v-.1,w*2.12,.074);
  c.loose=.042;
  c.line(ink,.31,x,y,u,v,w*2,.044);
  c.quad(ink,.63,[x,y],[u,v],[u,v-.024],[x-a,y-b]);
  c.line(edge,.34,x+a,y+b,u,v,.056,.011);
  if (len>4 || w<.5) {
    c.line(edge,.31,x-a*.76,y-b*.76,u,v,.092,.014);
    const m=x+(u-x)*.26,n=y+(v-y)*.26;
    for (let i=0;i<3;i++) {
      const dx=(u-x)*i*.067,dy=(v-y)*i*.067;
      c.line(edge,.21,m+dx+a*.4,n+dy+b*.4,m+dx+(u-x)*.074,n+dy+(v-y)*.074,w*.166);
      c.line(edge,.24,m+dx-a*.4,n+dy-b*.4,m+dx+(u-x)*.074,n+dy+(v-y)*.074,w*.166);
    }
  }
  c.line(black,.25,x-a,y-b,u,v,.066,.02);
  for(const t of [.083,.15,.21]) {
    const m=x+(u-x)*t,n=y+(v-y)*t;
    c.line(edge,.26,m+a*(1-t),n+b*(1-t),m-a*(1-t),n-b*(1-t),w*(t<.1?.19:.055));
  }
  c.line(black,.33,x-a,y-b,x+a,y+b,.071);
  c.loose=.075;
  for (const sign of [1,-1]) c.line(edge,.42,x-a*sign*.73,y-b*sign*.73,x-a*sign*.77-.43,y-b*sign*.93-.59,.12,.046);
  c.loose=0;
}

function crepe(c: Card,x: number,end: number,y: number,sag: number,ink: number): void {
  c.loose=.079;
  const height=(t:number): number => y-4*sag*t*(1-t)+.047*Math.sin(t*17);
  for(let i=0;i<35;i++) {
    const t=i/35,a=x+(end-x)*t,b=x+(end-x)*(i+1)/35;
    c.line(black,.12,a,height(t)-.061,b,height(t+1/35)-.062,.18,.177);
    c.line(ink,i%5<3?.23:.63,a,height(t),b,height(t+1/35),.03+.16*Math.abs(Math.sin(i)),.03+.16*Math.abs(Math.sin(i+1)));
  }
  c.loose=0;
}

function drape(c: Card,s: number,p: Inks): void {
  for (let i=0;i<10;i++) {
    const x=(9.67+i*.48)*s, waist=x+.94*s;
    c.line(i%2 ? 0x251646:p.b,.64,x-.74*s,11.68,waist,2.48,.86,.33);
    c.line(black,.11,x-.42*s,11.58,waist+.19*s,2.48,.29,.11);
    c.line(i%2 ? 0x44217b:p.b,.56,waist,2.44,x,-.01,.33,.65);
    c.line(0x8771bf,.49,x-.85*s,10.92,waist,2.53,.062,.009);
  }
  c.line(p.a,.5,s*10.4,2.44,s*14.65,2.32,.21,.24);
}

function practice(c: Card,s: number): void {
  const x=s*8.94;
  for(const a of [-.92,.92]) {
    tube(c,x+a,7.71,x+1.32*s+a,11.36,.079,smoke);
    tube(c,x+a,7.71,x-1.22*s+a,11.36,.069,smoke);
  }
  c.quad(black,0,[x-1.31,6.63],[x+1.32,6.38],[x+1.09,7.91],[x-1.58,8.11]);
  c.quad(smoke,.49,[x-1.21,6.69],[x+1.21,6.48],[x+.99,7.79],[x-1.48,8.03]);
  c.box(graphite,.32,x-.54,6.85,.96,.59);
  c.oval(0x966338,.39,x,6.6,.57,.21);
  c.oval(black,0,x,6.59,.49,.14);
  for(let i=-3;i<=3;i++) c.line(silver,.53,x+i*.14,6.49,x+i*.09-.06,5.92,.029);
}

function drum(c: Card,x: number,y: number,r: number,p: Inks): void {
  const u=x-.31*r;
  c.oval(black,0,x,y,r*1.05,r*1.04,22);
  c.oval(p.b,.18,x,y,r,r,23);
  for (let i=0;i<10;i++) {
    const a=i*Math.PI/5,dx=r*.96*Math.cos(a),dy=r*.96*Math.sin(a);
    c.line(silver,.36,x+dx,y+dy,u+dx,y+dy-.04,.052);
  }
  c.oval(black,.17,u,y,r*.93,r*1.049,21);
  c.oval(p.a,.31,u,y,r*.87,r*.98,20);
  c.oval(black,.1,u,y,r*.8,r*.9,19);
  c.oval(0xcdb78f,.26,u,y,r*.74,r*.837,20);
  c.oval(0x918776,.61,u+.033,y-.035,r*.36,r*.38,12);
  c.line(black,.13,u-.51*r,y-.54*r,u+r*.86,y+.46*r,.067,.053);
  c.oval(black,0,u+r*.86,y+.46*r,.122,.112);
  c.line(silver,.2,u-.54*r,y-.49*r,u+r*.86,y+.51*r,.041);
  c.line(black,.1,u+.36*r,y-.83*r,u-.69*r,y+.67*r,.122,.093);
  c.line(bone,.13,u+.36*r,y-.83*r,u-.69*r,y+.67*r,.063,.069);
  c.oval(black,.2,u-.69*r,y+.67*r,.105,.128);
}

export function* limeade(c: Card,p: Inks): Generator<void> {
  if (c.name==="wall") {
    truss(c,-14.8,11.32,14.71,11.09,.6);
    for(const s of [-1,1]) {
      for(let i=0;i<4;i++) {
        const x=s*(3.62+i*2.43),y=9.51-i*i*.52+(s<0?.45:0);
        pennant(c,x,y,s*(2.17+.7*i),3.08+i*.13,.96+i*.06,i%2===0?p.a:p.b,i%2===0?p.b:bone);
      }
      yield;
      drape(c,s,p);
      practice(c,s);
      yield;
    }
    crepe(c,-14.43,14.55,14.1,4.71,p.b);
  }
  if(c.name==="back") {
    c.hinge(-6.95,.95);
    crepe(c,-13.74,13.83,11.36,3.72,p.a);
    for (const s of [-1,1]) crepe(c,2.14*s,12.65*s,5.74,1.93,p.b);
  }
  if(c.name==="middle") {
    c.hinge(-5.41,.61);
    for(const s of [-1,1]) {
      for(let i=0;i<5;i++) {
        const x=s*(9.69+i*.49),y=.18+i*.64;
        c.box(black,0,x,0,s*.55,y);
        c.box(p.b,.41,x,y-.13,s*.62,.138);
        c.line(p.a,.42,x,y,x+s*.6,y,.062);
        tube(c,x,y,x+.42*s,y+.53,.052);
      }
    }
  }
  if(c.name==="front") {
    c.hinge(-3.66,.1);
    for(const s of [-1,1]) {
      for(let i=0;i<3;i++) {
        crepe(c,s*(2.16+i*2.52),s*(4.69+i*2.52),.78,.44,i%2?0x9980ca:p.a);
        c.oval(silver,.48,s*(2.16+i*2.52),.76,.084,.074);
      }
      yield;
    }
    c.fray(-9.79,-2.16,()=>.83,.028,0xb3afa0);
    c.fray(2.12,9.78,()=>.83,.027,0x96877d);
    c.pocket=[5.78,.015,-.94];
    c.foot(-4.19,1.94,.059);
    drum(c,-2.84,.88,.82,p);
    c.pocket=[-5.8,.04,-1];
    c.hinge(-3.61,.18);
    c.box(0x161223,.22,2.06,.19,1.39,3.23);
    for(let i=0;i<6;i++) {
      const x=2.09+i*.225;
      c.line(i%2===0 ? 0x382071:0x231444,.58,x,.44,x+.046,3.41,.192,.224);
    }
    c.fray(2.06,3.45,()=>3.39,.045);
    c.pocket=[-5.31,.39,-.69];
    for(let i=0;i<3;i++) {
      const x=2.24+i*.13,y=3.16-i*.86;
      tube(c,x,y,2.66,.38,.043);
      pennant(c,x,y,4.04+i*.14,y+.47-i*.45,.416,i%2?p.b:p.a,i%2?bone:p.b);
    }
    c.pocket=[-5.8,.04,-1];
    tube(c,2.22,.38,2.29,3.43,.046);
    c.pocket=[5.78,.015,-.94];
    scratch(c,-3.12,.64,.21,-.2);
    c.pocket=[0,0,1];
  }
}
