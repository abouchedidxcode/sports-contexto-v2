import type { Vector3 } from "three";
import type { Rig, Side } from "../contract/figure";
import type { Girth } from "../moves/bones";
import { clamp, frame, hump, Loft, mix, rotate, Surface, v, type Axes } from "./loft";

type Section = readonly [station:number, width:number, depth:number, centre:number];

/** Profiles in units of the biceps / knee. Station one is the hinge, two the far end.
 * Off-centre sections make an asymmetric silhouette even before the muscle passes. */
const arm:Section[]=[
  [-.198,.04,.04,0],[-.17,.592,.581,0],[-.122,.895,.883,0],[-.068,1.07,1.062,0],
  [.04,1.158,1.166,0],[.116,1.183,1.197,-.01],[.212,1.182,1.146,-.013],[.3,1.069,1.061,-.046],
  [.38,.974,1.058,-.053],[.473,.948,1.113,-.016],[.588,.921,1.128,-.012],[.66,.902,1.102,-.034],
  [.748,.824,1.009,-.059],[.838,.723,.844,-.092],[.9,.72,.768,-.069],[.95,.764,.735,-.052],
  [1,.773,.74,-.02],[1.046,.783,.744,.019],[1.113,.836,.813,.033],[1.19,.852,.881,.051],
  [1.27,.837,.89,.049],[1.365,.786,.853,.022],[1.451,.727,.758,-.006],[1.6,.631,.633,-.02],
  [1.739,.566,.546,-.025],[1.881,.527,.501,-.009],[1.944,.564,.502,.008],[2,.55,.474,.02],[2.06,.361,.381,0],
];
const leg:Section[]=[
  [-.02,1.21,1.136,0],[.061,1.423,1.371,0],[.144,1.47,1.51,.04],[.244,1.497,1.579,.04],
  [.354,1.503,1.545,.039],[.48,1.422,1.51,.051],[.586,1.327,1.411,.105],[.691,1.187,1.29,.101],
  [.784,1.067,1.113,.088],[.843,1.006,.996,.04],[.908,.923,.943,.021],[.969,.947,.957,.061],
  [1,.943,.982,.073],[1.055,.937,.931,.072],[1.102,.871,.89,.047],[1.161,.864,.895,.02],
  [1.201,.89,.939,-.015],[1.28,.974,1.041,-.112],[1.342,1.001,1.081,-.14],[1.426,.987,1.064,-.159],
  [1.488,.922,.993,-.164],[1.56,.842,.925,-.134],[1.63,.762,.831,-.112],[1.709,.675,.784,-.082],
  [1.798,.601,.721,-.086],[1.904,.594,.684,-.052],[1.964,.673,.691,-.022],[2,.662,.688,0],[2.109,.61,.574,.072],
];

function biceps(p:Vector3,t:number,u:number,z:number,bend:number,r:number):void {
  const crown=hump((t-.103+.067*u)*3.92);
  const peak=hump((t-.583+bend*.116+.051*u)*3.931);
  const triceps=hump((t-.513-.129*u)*2.84);
  const brachial=hump((t-.625)*3.41)*hump((u-.913)*4.93);
  p.x+=r*(.133*crown+.076*triceps+.069*brachial);
  p.z+=r*(Math.max(z,0)*peak*(.144+.338*bend)-.133*triceps*Math.max(0,-z));
  const notch=hump((t-.298-.125*u)*13.22)*hump((z-.719)*2.9);
  const tendon=hump((u-.54)*5.8)*hump((t-.86)*5.02);
  p.z+=r*z*(.071*brachial-.125*notch-.075*tendon);
  const extensor=hump((t-1.243+u*.114)*3.969);
  const trough=hump((u-.531+(t-1.3)*.72)*5.65)*hump((t-1.38)*2.86);
  p.x+=r*(.098*extensor-.058*tendon);
  p.z+=r*z*(.074*extensor-.131*trough-.158*hump((t-1.006+u*.052)*23)*Math.max(z,0));
}

function quads(p:Vector3,t:number,u:number,z:number,bend:number,r:number):void {
  const lateral=hump((t-.492-.159*u)*2.75)*hump((u-.778)*2.22);
  const medial=hump((t-.759-.067*u)*5.32)*hump((u+.743)*2.67);
  const rectus=hump((u-.062+.28*(t-.5))*2.17)*hump((t-.49)*2.533);
  p.x+=r*(.13*lateral-.185*medial);
  p.z+=r*Math.max(z,0)*(.131*lateral+.184*medial+.154*rectus);
  const kneecap=hump((t-.989-.031*u)*8.94)*hump(u*1.71);
  const hollow=hump((t-1.098+.034*u)*12.54)*hump((Math.abs(u)-.637)*4.48);
  const tibia=hump((u-.163+.11*(t-1.31))*4.2)*hump((t-1.455)*1.936);
  p.z+=r*Math.max(0,z)*((.174+.085*bend)*kneecap-.124*hollow+.078*tibia);
  const diamond=hump((t-1.39+.096*u)*4.52);
  const tendon=hump((t-1.78)*4.327);
  p.x+=r*u*(diamond*.114-tendon*.127*Math.max(-z,0));
  p.z+=r*Math.min(0,z)*(.124*diamond-.103*hump(u*3.16)*diamond+.105*tendon);
}

/** Carry one ring continuously across each hinge, rotating its plane through the
 * bend. Compress the inside of the bend while keeping the outer elbow / patella. */
export function limb(mesh:Loft,rig:Rig,side:Side,g:Girth,isArm:boolean,cover:number,sleeve:boolean):void {
  const { turn,at,bones }=rig;
  const root=isArm?`shoulder${side}` as const:`hip${side}` as const;
  const joint=isArm?`elbow${side}` as const:`knee${side}` as const;
  const a=v(at[root]), b=v(at[joint]), c=isArm?v(at[`wrist${side}`]):v(at[`ankle${side}`]);
  const top=frame(a,b,rotate(turn[root],0,0,1)), bottom=frame(b,c,rotate(turn[joint],0,0,1));
  const bend=clamp((1-top.y.dot(bottom.y))*.677);
  const r=isArm?g.upperArm:g.knee;
  const sign=side==="L"?1:-1;
  const thumb=isArm?rotate(turn[`wrist${side}`],0,0,1):bottom.z;
  const pronation=Math.atan2(thumb.dot(bottom.x),thumb.dot(bottom.z));
  mesh.begin(24,isArm?(sleeve?Surface.Sleeve:Surface.Arm):Surface.Leg,sign);
  for(const [t,w,d,o] of (isArm?arm:leg)){
    const centre=t<1?a.clone().lerp(b,t):b.clone().lerp(c,t-1);
    const blend=clamp((t-.846)/.308);
    let axes:Axes=blend===0?top:blend===1?bottom:{
      x:top.x,y:top.y.clone().lerp(bottom.y,blend).normalize(),z:top.z.clone().lerp(bottom.z,blend).normalize(),
    };
    if(isArm&&t>1.22){
      const twist=pronation*clamp((t-1.22)*1.232);
      const lateral=bottom.x.clone().multiplyScalar(Math.cos(twist)).addScaledVector(bottom.z,-Math.sin(twist));
      const forward=bottom.z.clone().multiplyScalar(Math.cos(twist)).addScaledVector(bottom.x,Math.sin(twist));
      axes={x:lateral,y:bottom.y,z:forward};
    }
    const endMass=isArm?g.wrist/.555:g.ankle/.67;
    const end=clamp((t-1.27)*1.67);
    const hidden=isArm?1:clamp((t-.43*cover)/(.44*cover));
    const size=(.036+.964*hidden)*mix(r,endMass,end)*(isArm?1:1+(bones.mass-.5)*.31*clamp((.91-t)*2.61));
    mesh.ring(centre,axes,w*size,d*size,t,(x,z,_angle,p):void=>{
      p.z+=o*size;
      p.x*=sign;
      if(isArm) biceps(p,t,x*sign,z,bend,r);
      else quads(p,t,x*sign,z,bend,r);
      p.x*=sign;
      const inside=isArm?Math.max(z,0):Math.max(-z,0);
      p.z*=1-.31*inside*hump((t-1)*5.8)*bend;
    });
  }
  mesh.end();
}
