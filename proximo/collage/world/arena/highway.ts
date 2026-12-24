import type { Card } from "./card";
import { black, bone, cans, graphite, scratch, silver, smoke, truss, tube, type Inks } from "./press";

function board(c: Card, s: number, level: number, {a,b}: Inks): void {
  const rise = (x: number): number => level+(level<3?.006:.014)*(x*x-4);
  const high = (x: number): number => rise(x)+(level<3?.43:.54)+.0018*x*x;
  const steps=45;
  const split=s<0?12:17;
  for(let i=0;i<steps;i++) {
    const x=2+i*.28, u=x+.28;
    const ink=(i<split || i>32) === (s>0) ? b : a;
    c.quad(black,0,[s*x,rise(x)-.18],[s*u,rise(u)-.18],[s*u,high(u)+.09],[s*x,high(x)+.09]);
    c.quad(ink,.07+.29*(1-i/steps),[s*x,rise(x)],[s*u,rise(u)],[s*u,high(u)],[s*x,high(x)]);
    if (i%10===4) c.line(black,0,s*x,rise(x),s*x,high(x),.04,.065);
    if (i%10===8) c.line(graphite,.5,s*x,rise(x)-.2,s*u,rise(u)-.2,.05);
  }
  const seam=s*(2+split*.28);
  c.cut(s>0 ? b:a,.17,seam-.23,rise(seam),seam+.005,rise(seam),seam+.01,high(seam),seam-.002,high(seam));
  c.line(bone,.15,seam-.22,rise(seam),seam+.08,high(seam),.044,.12);
  c.fray(2*s,14.6*s,high,.058,0xd9c7ad);
  c.fray(2*s,14.6*s,rise,-.034,0x968575);
  for(const x of [5.5,10.4,10.55]) scratch(c,s*x,rise(x)+.014,.31*s,1.46*s);
}

/** Long exposures of the distant tiers break up into small blocks of spot ink. */
function terraces(c: Card,s: number,level: number,p: Inks): void {
  for (let i=0;i<7;i++) {
    for (let j=0;j<38;j++) {
      const x=2.1+j*.326+c.roll()*.21;
      const y=level+.015*x*x+i*.3+c.roll()*.14;
      const choice=c.roll(), ink=choice<.19 ? p.a : choice<.29 ? p.b : choice<.6 ? silver : smoke;
      if (c.roll()<.13) continue;
      c.cut(ink,.56+c.roll()*.34,s*x,y,s*(x+.25),y+.02,s*(x+.21),y+.09+c.roll()*.21,s*(x+.02),y+.14);
    }
  }
  for (const x of [4.7,9.4,13.6]) {
    const base=level+.016*x*x;
    c.line(black,0,s*x,base,s*(x-.99),base+2.24,.74,.41);
    for(let i=1;i<12;i++) {
      const u=x-i*.083;
      if (i!==8) c.line(smoke,.66,s*(u-.24),base+i*.18,s*(u+.25-i*.01),base+i*.18+.035,.073);
    }
    c.line(silver,.53,s*(x+.34),base,s*(x-.83),base+2.23,.043,.016);
  }
}

function aisle(c: Card, s: number, p: Inks): void {
  c.hinge(-4.1,.48);
  c.box(black,0,s*10.42,0,s*2.03,3.36);
  c.box(graphite,.67,s*10.42,0,s*.21,2.66);
  c.box(s>0?p.a:p.b,.52,s*10.42,2.55,s*2.07,.51);
  c.line(silver,.33,s*10.38,3.07,s*12.52,3.07,.052);
  for(let i=0;i<12;i++) {
    const x=12.35-.073*i;
    c.line(i===6?graphite:smoke,.53,s*x,.18*i+.06,s*(x+1.07),.18*i+.09,.105);
  }
  for(const x of [10.44,12.35]) {
    for(let i=0;i<5;i++) tube(c,s*(x+.23*i),.41*i,s*(x+.23*i),.41*i+.67,.05);
    tube(c,s*x,.67,s*(x+.92),2.31,.074);
  }
}

function chair(c: Card, x: number, h: number): void {
  const w=.29+c.roll()*.04, lean=(c.roll()-.5)*.15;
  for (const s of [-1,1]) {
    c.line(black,0,x+s*w,.02,x-s*.21,.55,.093);
    c.line(smoke,.33,x+s*w,.023,x-s*.21,.54,.041);
  }
  c.cut(black,0,x-w,.47,x+w,.42,x+w+lean,h-.11,x+w+lean-.1,h,x-w+lean+.11,h,x-w+lean,h-.15);
  c.cut(0x776e61,.52,x-w+.057,.54,x+w-.05,.51,x+w+lean-.06,h-.14,x+w+lean-.13,h-.055,x-w+lean+.15,h-.048,x-w+lean+.05,h-.17);
  c.line(silver,.3,x-w+lean+.14,h-.054,x+w+lean-.12,h-.059,.021);
  c.line(black,0,x-w-.04,.48,x+w+.09,.42,.16,.12);
  c.line(silver,.51,x-w-.04,.51,x+w+.09,.44,.066,.048);
}

function tunnel(c: Card, s: number, p: Inks): void {
  c.hinge(-3.62,.24);
  const x = s<0 ? 5.76 : 6.31, end=x+2.2, top = s<0 ? 2.14 : 2.42;
  c.quad(black,0,[x*s,0],[end*s,0],[(end+.54)*s,top],[(x+.81)*s,top]);
  c.quad(0x312f2e,.38,[x*s,0],[(x+.83)*s,.23],[(x+.82)*s,top],[x*s,1.08]);
  c.quad(graphite,.43,[(end-.11)*s,0],[(end+.53)*s,.49],[(end+.52)*s,top],[(end-.11)*s,1.03]);
  c.box(black,0,(x+.75)*s,top-.62,1.99*s,.68);
  c.box(s<0?p.b:p.a,.31,(x+.81)*s,top-.48,1.91*s,.46);
  c.fray((x+.77)*s,(end+.56)*s,()=>top,.035);
  for(const [foot,reach] of [[x,.81],[end-.12,.67]] as const) {
    for(let i=0;i<=4;i++) {
      const a=(foot+reach*i/4)*s, b=.94+(top-.94)*i/4;
      tube(c,a,b-.05,a,b+.43,.035);
    }
    tube(c,foot*s,.91,(foot+reach)*s,top,.045);
    tube(c,foot*s,1.38,(foot+reach)*s,top+.44,.062,bone);
  }
  c.line(black,0,x*s,.08,(x+.81)*s,.23,.09);
  c.fray(s*(x+.8),s*(end+.52),()=>top-.48,-.033,0x9c9285);
  c.line(graphite,.18,s*(x+.8),top-.64,s*(end+.42),top-.67,.05);
  for(let i=0;i<5;i++) c.line(0x433c35,.45,(x+.8)*s,.09+i*.073,(end-.23)*s,.13+i*.067,.018);
}

function flights(c: Card, s: number): void {
  c.hinge(-3.64,.15);
  const origin = s<0 ? 2.05 : 2.12;
  const steps = 9;
  const point = (i:number): number => s*(origin+i*(s<0?.039:.086));
  c.quad(black,0,[point(0),.77],[point(0)+s*.96,.77],[point(steps)+s*.48,2.61],[point(steps),2.61]);
  for(let i=0;i<steps;i++) {
    const off = point(i), y=.91+i*.189;
    const right = off+s*(.91-.054*i);
    const chipped = (s<0 && i===4) || (s>0 && i===7);
    c.line(0x463c34,.37,off,y+.043,right,y+.034,.143,.12);
    if (!chipped) {
      c.line(0xa58f77,.29+i*.024,off,y,right,y-.009,.044,.057);
      c.line(silver,.38,off,y+.063,off+s*.27,y+.054,.024,.003);
    } else c.line(smoke,.24,off+.13*s,y,right,y-.042,.026,.064);
    if(i%4===0) tube(c,off,y,off,y+.44,.038);
  }
  tube(c,point(0),1.35,point(8),2.84,.062);
  tube(c,point(0)+s*.94,.91,point(8)+s*.51,2.46,.058,smoke);
  c.line(graphite,.4,point(0)+s*1.03,.94,point(8)+s*.59,2.44,.13,.022);
  c.box(black,0,point(steps)-s*.04,2.5,.54*s,.22);
}

/** A paper cup and its straw on top of the scorer’s table. */
function drink(c: Card,x: number,p: Inks): void {
  c.oval(black,.02,x+.13,.976,.39,.058,9);
  c.line(black,.16,x,.967,x-.045,1.46,.296,.415);
  c.line(p.a,.39,x,.99,x-.05,1.42,.239,.34);
  c.line(0x64341c,.56,x+.083,1.01,x+.063,1.45,.077,.11);
  c.line(bone,.29,x-.153,1.2,x+.113,1.28,.061,.093);
  c.oval(black,0,x-.051,1.46,.218,.081,10);
  c.oval(silver,.29,x-.066,1.478,.196,.056,10);
  c.line(bone,.21,x-.259,1.46,x+.08,1.445,.04,.021);
  c.line(black,0,x-.048,1.483,x-.12,1.75,.068);
  c.line(p.a,.12,x-.064,1.483,x-.133,1.73,.036);
  c.line(bone,.23,x-.135,1.731,x-.248,1.784,.039);
}

function desk(c: Card, s: number, p: Inks): void {
  c.hinge(-3.61,.03);
  const x=2.26, end=s>0?6.31:5.76;
  c.box(black,0,x*s,0,s*(end-x),.93);
  c.quad(p.b,.22,[s*(x+.059),.065],[s*(end-.06),.035],[s*(end-.075),.81],[s*(x+.038),.84]);
  c.cut(0x155580,.34,s*x,.06,s*(x+1.46),.06,s*(x+2.1),.84,s*x,.84);
  c.line(silver,.27,x*s,.884,s*end,.86,.056);
  c.line(smoke,.32,s*x,.04,s*x,.91,.075,.04);
  c.fray(s*x,s*end,()=>.899,.04,bone);
  c.quad(smoke,.22,[s*x,.91],[s*end,.89],[s*(end-.16),.98],[s*(x+.12),1.01]);
  c.line(silver,.18,s*x,.93,s*end,.92,.049,.032);
  scratch(c,s*2.6,.12,s*.34,1.43*s);
  for (let i=0;i<4;i++) scratch(c,s*(end-1.75+c.roll()),.16+c.roll()*.33,s*.21,1.22*s);
  // Table mic, score sheets and a coil of cable.
  const mic=s*(s===1?2.9:4.39);
  c.oval(black,0,mic,.99,.22,.042);
  c.line(black,.1,mic,.99,mic+.056,1.24,.077);
  c.line(silver,.26,mic-.024,.99,mic+.029,1.24,.026);
  c.line(black,0,mic+.056,1.22,mic-.21,1.36,.051);
  c.oval(black,.1,mic-.22,1.36,.09,.066);
  c.line(silver,.19,mic-.26,1.398,mic-.17,1.403,.02);
  c.line(black,0,mic,.98,mic+.37,.84,.024);
  c.line(black,0,mic+.37,.84,mic+.49,.94,.026,.009);
  c.quad(silver,.26,[s*3.72,.96],[s*4.22,.966],[s*4.09,1.06],[s*3.79,1.052]);
  c.line(bone,.22,s*3.69,.945,s*4.25,.953,.031,.013);
  if(s<0) drink(c,-3.06,p);
  c.loose=-.056;
  c.quad(0xb3a894,.37,[s*3.49,.96],[s*3.82,.91],[s*3.95,.71],[s*3.58,.79]);
  c.loose=0;
  c.line(black,.2,s*(end-1),.04,s*(end-.12),.34,.065,.003);
}

export function* highway(c: Card, p: Inks): Generator<void> {
  if (c.name==="wall") {
    truss(c,-14,13.4,14,12.8,.68);
    for (const s of [-1,1]) {
      terraces(c,s,4.08,p);
      yield;
      terraces(c,s,7.52,p);
      yield;
      board(c,s,6.67,p);
      board(c,s,3.32,p);
      yield;
      truss(c,s*.02,9.53,14.6*s,12.35,.53);
      truss(c,4.9*s,10.72,s*11.1,15.3,.45);
      for(const x of [3.2,8.7,11.3]) cans(c,x*s,9.49+.17*x,4,.22,bone);
      yield;
    }
  }
  if(c.name==="back") {
    c.hinge(-7.25,.95);
    for(const s of [-1,1]) {
      for (let i=0;i<7;i++) {
        const x=2+i*1.82, y=2.54+.012*x*x;
        c.box(black,0,s*x,1.6,s*1.85,y-1.64);
        c.box(smoke,.56,s*x,y-.41,s*1.66,.43);
        c.box(graphite,.44,s*x,y+.025,s*.13,.66);
      }
    }
  }
  if(c.name==="middle") for (const s of [-1,1]) {
    aisle(c,s,p);
    c.hinge(-5.31,.58);
    board(c,s,2.54,p);
    yield;
  }
  if(c.name==="front") for (const s of [-1,1]) {
    desk(c,s,p);
    tunnel(c,s,p);
    flights(c,s);
    yield;
  }
  if(c.name==="sides") for (const s of [-1,1]) {
    c.hinge(-2,.12,s*10.02,s*Math.PI*.45);
    for(let i=0;i<12;i++) if (i!==4 || s>0) chair(c,(.42+i*.78)*s,1.04+c.roll()*.14);
    yield;
  }
}
