import type { Card } from "./card";
import { black, bone, graphite, scratch, silver, smoke, tube, type Inks } from "./press";

function bough(c: Card,x: number,y: number,r: number,p: Inks): void {
  c.oval(0x112119,.47,x,y,r,r*.82,12);
  for(let i=0;i<19;i++) {
    const a=i*2.44, spread=.42+c.roll()*.51;
    const u=x+Math.cos(a)*r*spread,v=y+Math.sin(a)*r*spread*.79;
    const size=r*(.24+c.roll()*.22);
    const sun=(v-y-(u-x)*.42)/r;
    c.oval(sun>.28?p.b:sun>-.13?0x256645:0x18412f,.48+c.roll()*.37,u,v,size,size*.83,9);
    for(let k=0;k<4;k++) {
      const l=u+(c.roll()-.7)*size,t=v+c.roll()*size;
      c.cut(k===0?0x76a440:0x135432,.54,l,t,l+.08,t+.11,l+.32,t+.16,l+.22,t+.027);
    }
  }
}

function tree(c: Card,x: number,h: number,p: Inks): void {
  c.line(black,.13,x,0,x-.51,h,.59,.15);
  c.line(0x6d5037,.48,x-.18,.05,x-.63,h,.13,.03);
  for (let i=0;i<4;i++) {
    const s=i%2?1:-1, y=h*(.42+i*.14);
    c.line(black,.36,x-.29,y-.33,x+s*1.43,y+1.44,.33,.09);
    c.line(black,.3,x+s*.83,y+.86,x+s*2.11,y+1.28,.13,.036);
    bough(c,x+s*1.43,y+1.58,1.64-i*.16,p);
  }
  bough(c,x-.43,h+1.14,1.66,p);
}

function canvas(c: Card, x: number,y: number,half: number,rise: number,n: number,p: Inks): void {
  const width=2*half/n;
  const peak=x-half*.089;
  const hem=(u:number): number => y+rise*(.14-.18*((u-x)/half)**2)
    +(half>5 ? 1.34*Math.max(0,1-Math.abs((u-x)/6)) : 0);
  for(let i=0;i<n;i++) {
    const a=x-half+width*i,b=a+width;
    const ink=i%2 ? 0xe7c992:p.a;
    const left=peak+(a-peak)*.037, right=peak+(b-peak)*.037;
    const mid=(u:number): number => u+(peak-u)*.41;
    const lift=(u:number): number => hem(u)+rise*(.32-.042*Math.cos((u-x)/half*3));
    c.quad(ink,.31,[a,hem(a)],[b,hem(b)],[mid(b),lift(b)],[mid(a),lift(a)]);
    c.quad(ink,.43,[mid(a),lift(a)],[mid(b),lift(b)],[right,y+rise],[left,y+rise]);
    c.line(black,.14,a,hem(a),mid(a),lift(a),.036,.014);
    c.line(black,.21,mid(a),lift(a),left,y+rise,.015,.007);
    c.line(black,.22,b,hem(b),mid(b),lift(b),.07*width,.006);
    c.line(bone,.17,a+.05,hem(a),mid(a)+.03,lift(a),.028*width,.01);
    const flap=width*.3;
    c.loose=.018;
    c.cut(black,0,a,hem(a),b,hem(b),b-.04,hem(b)-flap,a+width*.53,hem(a)-flap*1.49,a,hem(a)-flap);
    c.cut(ink,.55,a,hem(a),b,hem(b),b-.04,hem(b)-flap*.82,a+width*.48,hem(a)-flap*1.39,a,hem(a)-flap*.84);
    c.loose=0;
  }
  c.fray(x-half,x+half,hem,.029);
  tube(c,peak,y+rise,peak,y+rise+.84,.052);
  c.loose=.056;
  c.cut(p.a,.26,peak,y+rise+.82,peak+width*.88,y+rise+.55,peak,y+rise+.38);
  c.loose=0;
}

function festoon(c: Card,a: number,b: number,y: number,sag: number,p: Inks): void {
  const v=(i:number): number => y-sag*(1-(i/9-1)**2);
  for(let i=0;i<18;i++) {
    const x=a+(b-a)*i/18, u=x+(b-a)/18;
    c.line(black,.1,x,v(i),u,v(i+1),.043,.049);
    c.line(smoke,.35,x,v(i)+.021,u,v(i+1)+.021,.018);
    c.loose=.026;
    if (i%2) {
      c.line(black,0,x,v(i),x,v(i)-.16,.084);
      c.oval(i===5?smoke:bone,.19,x,v(i)-.188,.075,.096,7);
    } else c.cut(i%4?p.a:p.b,.35,x,v(i),u,v(i+1),x+(u-x)*.62,v(i)-.61-c.roll()*.19);
    c.loose=0;
  }
}

function bale(c: Card,x: number,y: number): void {
  c.box(black,.1,x,y,1.49,.77);
  c.box(0xb18039,.52,x+.05,y+.04,1.39,.68);
  for(let i=0;i<37;i++) {
    const a=x+.08+c.roll()*1.33,b=y+.07+c.roll()*.59;
    c.line(i%2?bone:0x6a411c,.47,a-.094,b,a+.093,b+.11,.026,.009);
  }
  c.fray(x,x+1.49,()=>y+.71,.065,0xccaa68);
  for(const a of [x+.37,x+1.11]) c.line(0x4b331a,.12,a,y,a+.018,y+.77,.054,.073);
}

function cart(c: Card,x: number,p: Inks): void {
  for(const u of [x-.86,x+.82]) tube(c,u,.21,u,2.54,.057);
  c.box(black,.14,x-1.09,.36,2.18,1.04);
  c.box(p.b,.32,x-1.02,.42,2.05,.83);
  c.line(silver,.21,x-1.2,1.36,x+1.18,1.36,.094);
  c.line(black,.21,x+.93,.53,x+1.33,.03,.095);
  c.line(p.a,.39,x-1.15,.66,x+1.16,.64,.13,.19);
  c.fray(x-1,x+1,()=>1.22,.028,0xc6bc91);
  c.line(0x144733,.37,x+.92,.87,x+.46,1.03,.078,.01);
  scratch(c,x+.23,.73,.24,.89);
  c.oval(black,.04,x-.68,.53,.54,.54,16);
  c.oval(0xbcaf89,.29,x-.68,.53,.464,.464,16);
  c.oval(graphite,.41,x-.68,.53,.391,.391,14);
  for(let i=0;i<9;i++) c.line(silver,.3,x-.68,.53,x-.68+.42*Math.cos(i*.7),.53+.42*Math.sin(i*.7),.024);
  c.oval(black,.06,x-.68,.53,.088,.088,8);
  for(let i=0;i<6;i++) {
    const u=x+.055+i*.119,v=1.46+c.roll()*.13;
    c.oval(black,0,u,v,.142,.126,8);
    c.oval(0xefbb28,.18,u-.01,v+.01,.115,.105,8);
  }
  c.quad(bone,.38,[x-.65,1.4],[x-.29,1.4],[x-.23,2.11],[x-.67,2.08]);
  c.box(0xe3aa12,.3,x-.599,1.45,.286,.39);
  c.oval(silver,.51,x-.64,1.75,.156,.21,8);
  c.oval(black,.46,x-.69,1.75,.074,.138,8);
  c.line(bone,.17,x-.72,1.91,x-.81,1.79,.042);
  c.line(bone,.23,x-.79,1.72,x-.68,1.59,.038);
  c.line(0x795633,.51,x-.07,1.39,x+.77,1.39,.095);
  c.oval(0xe2bb4c,.22,x+.25,1.68,.13,.104,8);
  c.cut(0x68a842,.44,x+.25,1.79,x+.21,1.92,x+.39,1.84);
  c.line(black,.11,x-.7,2.1,x-.22,2.1,.09);
  c.line(silver,.27,x-.38,1.48,x-.32,1.97,.028);
  canvas(c,x,2.43,1.28,.89,7,p);
}

/** A corner of the tent, stretched out over the first bench on a lower spar. */
function valance(c: Card,p: Inks): void {
  c.hinge(-4.19,.28);
  c.pocket=[.78,.07,.56];
  const hem=(x:number): number => 4.62-.57*Math.sin((x-2.37)*.8);
  for (let i=0;i<9;i++) {
    const a=2.37+i*.763,b=a+.763;
    const l=hem(a),r=hem(b), ink=i%2?p.a:0xdec791;
    c.quad(black,.17,[a,l-.21],[b,r-.24],[b+.61,r+1.25],[a+.61,l+1.25]);
    c.quad(ink,.27,[a,l],[b,r],[b+.61,r+1.25],[a+.61,l+1.25]);
    c.line(black,.01,a,l,a+.61,l+1.24,.062,.018);
    c.line(silver,.34,a+.06,l,a+.69,l+1.23,.022,.064);
    c.loose=.049;
    c.cut(black,0,a,l,b,r,b-.03,r-.21,a+.43,l-.48,a+.06,l-.32);
    c.cut(ink,.47,a,l,b,r,b-.03,r-.18,a+.41,l-.4,a+.06,l-.29);
    c.loose=0;
  }
  c.fray(2.37,9.23,hem,.04);
  tube(c,2.37,0,2.37,4.68,.105);
  tube(c,9.23,0,9.23,5.1,.089);
  c.pocket=[0,0,1];
}

export function* orchard(c: Card,p: Inks): Generator<void> {
  if(c.name==="wall") {
    for(const s of [-1,1]) {
      tree(c,s*10.91,7.46,p);
      yield;
      tree(c,s*6.43,5.31,p);
      yield;
    }
    canvas(c,0,5.49,12.26,5.11,15,p);
  }
  if (c.name==="back") {
    c.hinge(-6.91,.91);
    for(const s of [-1,1]) {
      tube(c,s*11.69,0,s*11.71,6,.21,0x9a7544);
      tube(c,s*2.28,0,s*2.28,6.94,.16,0x967450);
      festoon(c,2.26*s,11.76*s,5.42,1.68,p);
    }
  }
  if(c.name==="middle") {
    c.hinge(-5.13,.46);
    for(const s of [-1,1]) {
      bale(c,s>0?8.3:-10.38,0);
      if(s>0) bale(c,9.86,.02);
      if(s>0) bale(c,9.04,.78);
    }
  }
  if(c.name==="front") {
    c.hinge(-3.69,.07);
    c.pocket=[4.81,.012,-.582];
    c.foot(-4.53,2.21,.084);
    c.box(0x181f17,.44,-4.29,.91,1.77,1.48);
    cart(c,-3.28,p);
    c.pocket=[0,0,1];
    yield;
    c.pocket=[-6.04,0,-1];
    bale(c,2.18,.04);
    c.foot(2.16,1.53,.08);
    scratch(c,2.48,.11,.22,.9);
    for(let j=0;j<25;j++) {
      const x=2.19+c.roll()*1.36;
      c.line(j%3===0?bone:0x995620,.23,x,.57,x+.09*c.roll(),.77+c.roll()*.16,.023,.012);
    }
    c.pocket=[0,0,1];
    c.hinge(-4.35,.33);
    tube(c,2.09,0,2.28,3.15,.072);
    c.line(black,0,2.34,.3,2.42,2.1,.29,.18);
    c.line(0x725134,.43,2.27,.26,2.37,2.16,.091,.022);
    c.line(black,.12,2.4,2.08,3.37,3.6,.21,.069);
    c.line(0x725134,.43,2.34,2.07,3.33,3.63,.048,.008);
    c.line(black,.24,2.68,2.55,2.68,3.59,.09,.056);
    bough(c,3.45,3.71,1.08,p);
    tube(c,8.92,.02,8.94,3.31,.084);
    festoon(c,2.24,8.94,3.22,.54,p);
    yield;
    valance(c,p);
  }
}
