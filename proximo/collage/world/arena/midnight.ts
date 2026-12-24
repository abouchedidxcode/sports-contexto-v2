import type { Card } from "./card";
import { black, bone, graphite, scratch, silver, smoke, tube, type Inks } from "./press";
import { aerial, disc, tank } from "./sky";

/** Banks of low cloud with a rubbed-out edge. The moon itself is on the next print. */
function clouds(c: Card): void {
  for(const [x,y,length,rise] of [[-14.76,7.86,15.24,2.48],[-1.51,7.23,15.82,2.54],[3.68,4.04,11.04,2.14]] as const) {
    const top=(t:number): number => {
      const arc=Math.sin(t*Math.PI);
      const billow = Math.sqrt(Math.max(0,1-(2*((t*4.31)%1)-1)**2));
      return y+rise*(arc*(.44+.57*billow+.14*Math.cos(12*t))-.12*t+.023*Math.sin(t*124));
    };
    const low=(t:number): number => y-.18*rise*Math.sin(t*Math.PI)-t*.5;
    for(let i=0;i<53;i++) {
      const a=i/53,b=(i+1)/53,u=x+length*a,v=x+length*b;
      c.quad(0x384273,.64,[u,low(a)],[v,low(b)],[v,top(b)],[u,top(a)]);
      c.quad(0x26284d,.49,[u,low(a)],[v,low(b)],[v,top(b)*.64+low(b)*.36],[u,top(a)*.64+low(a)*.36]);
      if (i%9<6) c.line(0x676380,.61,u,top(a),v,top(b),.021,.047);
    }
    c.line(0x53537e,.46,x+.94,y+.16,x+length-.26,y-.35,.083,.008);
  }
}

function skyline(c: Card, s: number, heights: number[], p: Inks): void {
  let x=2.04;
  const width=12.4/heights.length;
  for(const [i,h] of heights.entries()) {
    const w=width*(i%2?.84:1.16);
    c.box(black,.1,x*s,0,s*(w+.04),h);
    c.quad(0x27316b,.52,[x*s,h],[(x+w*.33)*s,h+.18],[(x+w*.33)*s,.3],[x*s,.3]);
    c.box(i%3?0x191b2a:0x272636,.34,(x+w*.33)*s,.15,s*w*.67,h);
    c.box(black,.1,(x+.13)*s,h,w*s*.44,.18+c.roll()*.33);
    if (i%3===0) aerial(c,(x+.38)*s,h,.53);
    if (h>6) {
      c.box(black,0,(x+w*.18)*s,h,w*s*.59,.55);
      c.box(black,0,(x+w*.31)*s,h,w*s*.34,1.02);
      tube(c,(x+w*.48)*s,h+.61,(x+w*.48)*s,h+2.05,.058,0x434680);
      c.box(p.a,.22,(x+w*.48)*s,h+1.96,.061,.13);
    }
    c.line(i%2===0?p.b:silver,.34,s*x,h,s*(x+w*.33),h+.19,.033);
    for(let j=0;j<Math.floor(w/.22);j++) {
      const a=x+j*.216+.075;
      const light=c.roll();
      for(let k=0;k<(h-.32)/.34;k++) {
        if (c.roll()>.53) continue;
        const v=h-.32-k*.34;
        c.box(c.roll() < .27 ? (light<.7?p.a:bone) : 0x5964ac,.24+c.roll()*.55,a*s,v,.108*s,k%3===0?.09:.17);
      }
    }
    x+=w;
  }
}

function mast(c: Card,x: number,h: number,lean: number,p: Inks): void {
  for(const d of [-1,1]) tube(c,x+d*.31,0,x+d*.13,h,.081,smoke);
  for(let i=0;i<9;i++) {
    const u=i%2===0?-1:1;
    c.line(smoke,.52,x+u*(.31-i*.02),i*h/9,x-u*(.29-i*.02),(i+1)*h/9,.062);
  }
  c.line(black,0,x-1.03,h-lean,x+1.04,h+lean,1.21,1.26);
  c.line(silver,.3,x-1.02,h-lean+.6,x+1.04,h+lean+.6,.056,.028);
  for(let i=0;i<8;i++) {
    const u=i%4*.48-.73, y=h+(i<4?.27:-.21)+lean*u;
    c.oval(smoke,.23,x+u,y,.22,.22,8);
    c.oval(black,0,x+u+.015,y-.023,.19,.19,8);
    c.loose=.024;
    c.oval(i===2?p.b:bone,.26+c.roll()*.43,x+u-.012,y-.026,.139,.13,9);
    c.loose=0;
  }
}

function vent(c: Card,x: number,y: number,w: number,p: Inks): void {
  c.box(black,0,x,y,w,w*.88);
  c.box(0x333445,.39,x+.045,y+.04,w-.09,w*.88-.08);
  c.line(silver,.22,x,y+w*.88,x+w,y+w*.88,.032);
  for(let i=0;i<5;i++) {
    const v=y+w*(.13+i*.14);
    c.line(black,.03,x+.11,v,x+w-.12,v+.028,.073);
    c.line(i===4?silver:p.b,.29,x+.13,v+.044,x+w-.11,v+.06,.026);
  }
}

export function* midnight(c: Card,p: Inks): Generator<void> {
  if(c.name==="wall") {
    clouds(c);
    yield;
    for (let i=0;i<19;i++) {
      const x=i%2===0?-14.34:14.43, y=4.84+i*.32;
      c.line(0x242c5f,.81,x,y,x*(.18+c.roll()*.4),y-.79,.43,.035);
    }
    for(let i=0;i<88;i++) {
      const x=c.roll()*28-14, y=3+c.roll()*10;
      c.box(i%3?p.b:silver,.41,x,y,.029,.021+c.roll()*.054);
    }
    c.pocket=[-.22,-.05,.67];
    c.moon=true;
    disc(c,-4.35,4.63,4.21,0xf3d975,.29,bone);
    yield;
    for(let i=0;i<20;i++) {
      const a=i*2.4, r=1.38+c.roll()*2.29;
      const x=-4.35+r*Math.cos(a),y=4.63+r*Math.sin(a);
      const w=.04+c.roll()*.49,h=.06+c.roll()*.28;
      if (x>-.62) continue;
      c.oval(0x96794a,.47,x,y,w,h,9);
      c.oval(0xe4c16a,.29,x-w*.08,y-h*.19,w*.9,h*.89,9);
    }
    c.line(0x1d2451,.3,-12.4,6.84,-5.91,6.23,.23,.024);
    c.line(black,.32,-8.11,6.06,-3.35,5.67,.085,.001);
    c.moon=false;
    c.pocket=[0,0,1];
    skyline(c,-1,[.76,1.87,2.14,3.14,2.39,4.07,5.65,4.63,6.46],p);
    yield;
    skyline(c,1,[3.75,4.78,3.45,6.47,7.85,5.54,4.12,5.27,3.22],p);
  }
  if(c.name==="back") {
    c.hinge(-6.73,.89);
    mast(c,-10.12,6.27,.21,p);
    mast(c,9.03,5.14,-.16,p);
    c.box(black,0,7.35,0,6.84,2.63);
    c.box(black,0,-13.51,0,6.26,1.72);
    aerial(c,-8.72,1.71,1.6);
    for (let i=0;i<14;i++) {
      const wire=(k:number): number => 5.94-.18*k+.0128*k*k;
      c.line(black,.12,-10.15+.54*i,wire(i),-9.61+.54*i,wire(i+1),.043);
    }
    c.line(black,0,-2.59,6.16,-2.61,.51,.063);
    c.line(black,0,-2.92,5.96,-2.31,5.95,.084);
    for(let i=0;i<3;i++) {
      const x=-8.72+i*.21;
      c.line(black,0,x,5.75,x+.14,5.64,.026);
      c.line(black,0,x+.14,5.64,x+.24,5.79,.021);
    }
  }
  if(c.name==="middle") {
    c.hinge(-5.49,.58);
    c.box(0x252533,.58,8.05,0,5.21,2.1);
    for(let i=0;i<4;i++) {
      const x=8.7+i*.91;
      c.box(i===1?p.a:p.b,.58,x,1.16,.3,.56);
      c.line(black,.18,x-.12,1.53,x+.4,1.53,.05);
    }
    vent(c,-9.72,.91,1.6,p);
    for(const x of [-7.88,10.12,11.65]) {
      tube(c,x,.45,x,3.25+x*.08,.19,silver);
      tube(c,x-.04,3.28+x*.08,x+.65,3.28+x*.08,.22);
    }
  }
  if(c.name==="front") for(const s of [-1,1]) {
    if (s<0) {
      c.hinge(-5.31,.78);
      c.pocket=[0,.31,1];
      const heights=[2.09,2.48,2.84,2.33,2.59];
      for(const [i,h] of heights.entries()) {
        const x=-2.07-i*.46;
        c.box(0x11121b,.2,x,.04,-.49,h-.04);
        c.box(black,0,x-.31,h,.16,.13);
        for(let j=0;j<6;j++) if(c.roll()<.75) c.box(c.roll()<.4?p.a:0x777ab0,.25,x-.17-.14*(j%2),h-.19-.14*Math.floor(j/2),.07,.083);
      }
      c.pocket=[0,0,1];
    }
    c.hinge(-3.82,.04);
    c.box(0x181927,.23,2.04*s,0,10.37*s,.87);
    for(let j=0;j<4;j++) for(let i=0;i<12;i++) {
      const x=2.13+i*.82+(j%2)*.36;
      c.box(c.roll()<.54?0x343349:0x333239,c.roll()*.55,x*s,.065+j*.19,s*.78,.159);
    }
    c.line(p.b,.17,s*2.06,.85,s*12.64,.85,.12,.13);
    c.fray(s*2.05,s*12.63,()=>.92,.034);
    tube(c,s*3.19,.28,s*9.18,.28,.1,smoke);
    for(const x of [3.46,5.17,7.72]) c.box(black,0,x*s,.16,.08,.23);
    if(s<0) {
      vent(c,-3.64,.08,1.49,p);
      const x=-2.97,y=.74;
      c.oval(silver,.24,x,y,.56,.54,18);
      c.oval(black,0,x,y,.52,.51,18);
      c.spindle=[x,y];
      for (let i=0;i<6;i++) {
        const a=i*Math.PI/3;
        c.line(0x8793be,.25,x,y,x+.43*Math.cos(a),y+.43*Math.sin(a),.07,.21);
      }
      c.spindle=null;
      c.oval(black,0,x,y,.14,.14);
      for(let j=-3;j<=3;j++) {
        const dh=Math.sqrt(.25-.0225*j*j);
        c.line(graphite,0,x-dh,y+.15*j,x+dh,y+.15*j,.039);
      }
      aerial(c,-2.3,1.52,.54);
    }
    else {
      c.hinge(-3.66,.14);
      c.pocket=[.996,-.223,.61];
      c.box(0x141424,0,2.16,.64,1.64,2.13);
      c.box(black,0,2.18,.59,1.61,.28);
      c.line(silver,.37,2.21,.82,3.76,.82,.048);
      tank(c,2.94,.52,.62,0x8f9ac3);
      c.line(0xe8ce89,.28,2.21,2.97,2.911,3.468,.047,.025);
      c.line(bone,.24,2.31,2.97,2.31,1.62,.052,.017);
      c.line(silver,.3,2.28,1.55,2.12,.55,.046,.015);
      c.line(0xc9aa72,.24,2.86,2.91,2.58,2.95,.216,.07);
      c.oval(p.a,.18,2.916,3.556,.038,.047,6);
      c.box(black,0,2.13,.44,1.54,.14);
      c.line(smoke,.34,2.15,.58,3.7,.57,.04);
      scratch(c,2.33,.32,.38,.81);
      c.pocket=[0,0,1];
    }
    yield;
  }
  if(c.name==="sides") {
    c.hinge(-1,.28,10.06,1.43);
    vent(c,.27,.04,1.32,p);
    vent(c,1.72,.04,.96,p);
  }
}
