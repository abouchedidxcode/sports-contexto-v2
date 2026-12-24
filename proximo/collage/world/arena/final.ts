import type { Card } from "./card";
import { black, bone, graphite, scratch, silver, smoke, truss, tube, type Inks } from "./press";

function rays(c: Card,p: Inks): void {
  for(let i=0;i<42;i++) {
    const a=i*Math.PI*2/42+.016*c.roll();
    const dx=Math.cos(a), dy=Math.sin(a);
    const reach=Math.min(13.46/Math.abs(dx),dy<0 ? -2.38/dy : 16.52/dy);
    // Pull the tips back from the shooter's sightline. Ragged ends lead into the
    // opening instead of a rectangular mask biting across all the rays.
    const edge = 2.02 + c.roll()**2*.86;
    const start = Math.min(edge / Math.max(.01,Math.abs(dx)), dy>0 ? 4.29/dy : reach);
    if(reach<start) continue;
    const w=reach*(i%3===1?.143:.108);
    const u=dx*reach,v=2.69+dy*reach;
    const ink=i%3===1?p.a:i%3===2?p.b:0xb78847;
    c.line(ink,.21+c.roll()*.27,dx*start,2.69+dy*start,u,v,w*.044,w);
    c.line(i%3===1?p.b:silver,.54,dx*start,2.69+dy*start,u-dy*w*.55,v+dx*w*.55,.011,w*.081);
  }
}

function cube(c: Card,p: Inks): void {
  for(const s of [-1,1]) {
    tube(c,2.13*s,10.26,3.69*s,14.2,.081);
    tube(c,s*.12,10.15,s*.9,14.21,.066);
    c.quad(black,0,[0,6.86],[s*2.95,7.54],[s*3.09,10.43],[0,10.11]);
    c.quad(s>0?p.a:p.b,s>0?.55:.24,[0,7.05],[s*2.82,7.71],[s*2.85,10.31],[0,9.96]);
    c.quad(black,.06,[s*.16,7.35],[s*2.72,7.93],[s*2.76,9.94],[s*.16,9.66]);
    for(let i=0;i<5;i++) for(let j=0;j<4;j++) {
      const x=.44+i*.497,v=7.71+x*.217+j*(.556-.034*x);
      c.oval(smoke,.34,x*s,v,.216,.22,8);
      c.oval(black,.21,x*s+.019,v-.028,.201,.205,8);
      const hot=c.roll()>.16;
      c.oval(hot?(s<0?bone:p.b):graphite,.22+c.roll()*.47,x*s-.011,v,.154,.15,9);
      c.line(hot?bone:silver,.3,x*s-.14,v+.11,x*s+.03,v+.16,.034,.014);
    }
    c.line(silver,.23,.02*s,10.07,3.14*s,10.51,.094);
    tube(c,0,6.95,s*2.97,7.58,.081,s>0?smoke:silver);
  }
  c.line(black,0,0,6.91,0,10.11,.16);
  c.line(bone,.4,-.063,6.94,-.063,10.07,.056,.014);
}

function balcony(c: Card,s: number,p: Inks): void {
  c.hinge(-6.54,.87);
  c.box(black,.21,s*2.02,4.67,s*10,1.01);
  c.box(0x76231d,.47,s*2.04,4.96,s*9.96,.53);
  for(let x=2.08;x<11.99;x+=.83) {
    tube(c,s*x,5.55,s*x,5.82,.052);
    c.line(black,.15,s*x,4.77,s*(x+.21),4.51,.153,.14);
    c.line(p.b,.31,x*s,5.02,s*(x+.34),5.38,.14,.069);
    c.line(p.a,.33,(x+.22)*s,5.02,s*(x+.56),5.38,.13,.055);
  }
  c.line(p.b,.33,2*s,5.58,12*s,5.59,.129,.082);
  c.fray(2*s,12*s,()=>5.63,.044);
  tube(c,s*2,5.85,s*12,5.85,.056);
}

function standard(c: Card,x: number,y: number,w: number,h: number,p: Inks): void {
  c.line(black,0,x-w*.61,y,x+w*.62,y,.107);
  c.loose=.044;
  c.box(black,.09,x-w*.49,y-h,w,h);
  c.box(p.a,.29,x-w*.51,y-h+.04,w-.036,h-.02);
  c.quad(0x73221a,.23,[x-w*.37,y-h],[x-w*.14,y-h],[x+.06,y],[x-w*.28,y]);
  for(const s of [-1,1]) {
    c.line(p.b,.22,x+s*w*.42,y,x+s*w*.42,y-h,.081);
    c.line(bone,.39,x+s*w*.34,y,x+s*w*.34,y-h,.027);
  }
  for(let i=0;i<8;i++) {
    const a=i*Math.PI*.25;
    c.line(p.b,.16,x,y-h*.71,x+w*.34*Math.cos(a),y-h*.71+w*.35*Math.sin(a),.11,.01);
  }
  c.line(p.b,.3,x-w*.5,y-h+.16,x+w*.49,y-h+.16,.08);
  for(let i=0;i<8;i++) c.line(silver,.44,x+w*(i/8-.45),y-h,x+w*(i/8-.52),y-h-.14-c.roll()*.11,.051);
  c.loose=0;
}

function camera(c: Card,x: number,y: number,r: number,turn: number): void {
  const u=x+r*turn;
  const grip=x+(turn>0?-.26:.26)*r;
  c.quad(black,.05,[grip-.18,.85],[grip+.14,.84],[x+.14,y],[x-.22,y]);
  c.quad(0x956540,.48,[grip-.11,.87],[grip+.08,.85],[x+.07,y],[x-.15,y]);
  c.line(smoke,.32,grip-.15,.95,grip+.11,.93,.083,.1);
  c.line(silver,.43,grip-.14,.98,grip+.09,.97,.029,.007);
  c.line(black,.03,u+.076,.83,u-.025,y-.12*r,.119,.2);
  c.box(black,0,x-.47*r,y-.22*r,.94*r,.58*r);
  c.box(graphite,.31,x-.41*r,y-.18*r,.85*r,.48*r);
  c.box(black,.12,x-.19*r,y+.27*r,.37*r,.23*r);
  c.line(silver,.24,x-.43*r,y+.28*r,x+.37*r,y+.28*r,.043);
  c.line(black,.21,x,y,u,y-.03,.58*r,.68*r);
  c.line(smoke,.48,x,y+.19*r,u,y+.21*r,.109*r);
  c.line(bone,.29,x,y+.26*r,u,y+.248*r,.034,.007);
  c.oval(graphite,.18,x-.27*r,y+.23*r,.089*r,.071*r,8);
  for (const i of [.31,.61]) c.line(0x413e39,.29,x+(u-x)*i,y-.16*r,x+(u-x)*i,y+.24*r,.029);
  c.oval(black,.1,u,y,r*.343,r*.399,12);
  c.oval(silver,.14,u,y,r*.292,r*.334,12);
  c.oval(black,0,u,y,r*.242,r*.294,12);
  c.oval(0x614526,.44,u,y,r*.138,r*.168,8);
  c.oval(bone,.16,u-.053*r,y+.06*r,.043*r,.041*r,7);
  for(let finger=0;finger<3;finger++) {
    const y0=y+r*(.064-finger*.071);
    const thumb=x-(turn>0?.39:-.39)*r;
    c.line(black,.14,thumb,y0-.028,thumb+turn*.24,y0-.004,.104,.08);
    c.line(0xc7916d,.29,thumb,y0,thumb+turn*.24,y0+.018,.065,.047);
  }
  if(x>-3.3 && x<0 || c.roll()>.57) {
    c.line(black,.13,x,y+.33*r,x-.043,y+.58*r,.082);
    c.line(black,.16,x-.246*r,y+.586*r,x+.241*r,y+.703*r,.277*r,.307*r);
    c.line(bone,.24,x-.189*r,y+.608*r,x+.187*r,y+.704*r,.152*r,.165*r);
    for(let i=0;i<4;i++) c.line(smoke,.31,x+(i*.09-.17)*r,y+(.57+i*.021)*r,x+(i*.09-.201)*r,y+(.666+i*.022)*r,.013);
  }
}

function photographers(c: Card,s: number,p: Inks): void {
  c.hinge(-3.605,.01);
  c.box(black,0,s*2.04,0,s*9.93,.91);
  c.box(0x30191a,.5,s*2.04,.91,s*9.93,.062);
  c.quad(p.a,.44,[2.07*s,.08],[11.93*s,.07],[11.96*s,.84],[2.06*s,.81]);
  c.line(p.b,.28,s*2.06,.19,s*11.95,.24,.156,.07);
  c.fray(2.03*s,11.94*s,()=>.86,.044,bone);
  for (let i=0;i<7;i++) {
    const x=s*(2.88+i*1.29+c.roll()*.18);
    if(i===(s<0?3:2) || (i>0 && c.roll()<.12)) continue;
    const height=1.19+c.roll()*.29, size=.72+c.roll()*.36;
    camera(c,x,height,size,-s*(.31+c.roll()*.38));
    if(i===0 && s<0) {
      const u=x-.04,v=height+.67*size;
      for(let k=0;k<7;k++) {
        const a=k*.647-.2;
        c.line(k%2?p.b:bone,.24,u+.25*Math.cos(a),v+.21*Math.sin(a),
          u+(.42+.19*c.roll())*Math.cos(a),v+(.53+.22*c.roll())*Math.sin(a),.076,.002);
      }
    }
    scratch(c,x,.24,.21,.89);
  }
}

function serpentine(c: Card,x: number,y: number,p: Inks): void {
  const len=.5+c.roll()*1.12,dir=c.roll()<.5?-1:1;
  c.loose=-.085;
  for(let i=0;i<8;i++) {
    const at=(k:number): number => x+dir*(.13*Math.sin(k*1.42)+k*.07);
    c.line(i%4<2?p.b:p.a,.18,at(i),y-len*i/8,at(i+1),y-len*(i+1)/8,.044,.063);
  }
  c.loose=0;
}

export function* final(c: Card,p: Inks): Generator<void> {
  if (c.name==="wall") {
    rays(c,p);
    yield;
    truss(c,-14.38,13.94,14.46,14.18,.52);
    for(const s of [-1,1]) {
      for(let i=0;i<3;i++) {
        const x=s*(5.22+i*3.56);
        standard(c,x,11.87+c.roll()*.72,1.12+c.roll()*.28,3.31+c.roll()*2.59,p);
      }
      for(let i=0;i<20;i++) serpentine(c,s*(2.61+c.roll()*10.82),4.31+c.roll()*6.54,p);
      yield;
    }
    cube(c,p);
  }
  if(c.name==="back") for(const s of [-1,1]) {
    balcony(c,s,p);
    yield;
  }
  if(c.name==="middle") for(const s of [-1,1]) {
    c.hinge(-4.32,.41);
    c.pocket=[s*-1.68,.61,.545];
    c.box(black,.32,s*8.22,1.24,s*1.49,4.77);
    standard(c,s*8.78,6.33,1.41,4.88,p);
    c.pocket=[0,0,1];
    for(let i=0;i<8;i++) serpentine(c,s*(2.16+c.roll()*9.77),2.79+c.roll()*2.93,p);
    serpentine(c,s*2.84,3.03,p);
  }
  if(c.name==="front") for(const s of [-1,1]) {
    photographers(c,s,p);
    yield;
  }
}
