import type { Cut, Rig } from "../contract/figure";
import type { Girth } from "../moves/bones";
import { clamp, frame, hump, Loft, rotate, Surface, v } from "./loft";
import { pleat } from "./jersey";

export const lengths:Record<Cut,readonly [leg:number,flare:number,band:number,vent:number]>={
  belted:[.43,1.18,.048,.074],short:[.335,1.188,.033,.127],loose:[.832,1.173,.044,.169],
  baggy:[1.019,1.217,.052,.089],slim:[.688,1.113,.041,.129],
};

/** A single waistband above two joined half-patterns. Each begins flat at the centre
 * seam, then opens into a flared cylinder on the axis of that thigh. */
export function shorts(mesh:Loft,rig:Rig,cut:Cut,g:Girth):void {
  const { at, bones, turn }=rig;
  const hips=v(at.hips), waist=v(at.waist);
  const pelvis=frame(waist,hips,rotate(turn.hips,0,0,1));
  const [length,flare,band,vent]=lengths[cut];
  const waistband=waist.clone().addScaledVector(pelvis.y,band*.193);
  const width=g.waistWide*1.07, depth=g.waistDeep*1.124;
  mesh.begin(48,Surface.Waist);
  for(const [t,r] of [[-.58,.83],[-.18,1.026],[.03,1.05],[.13,1.037],[.8,1.044],[.925,1.053],[1,1.036],[1.07,.988]] as const){
    mesh.ring(waist.clone().addScaledVector(pelvis.y,band*(t-.17)),pelvis,width*r,depth*r,t,(x,z,a,p):void=>{
      p.y+=band*(.155*Math.cos(3*a+.422)-.137*x);
      p.z+=z*.0012*Math.sin(a*29);
    });
  }
  mesh.end();

  for(const side of ["L","R"] as const){
    const s=side==="L"?1:-1;
    const hip=v(at[`hip${side}`]), knee=v(at[`knee${side}`]);
    const thigh=frame(hip,knee,rotate(turn[`hip${side}`],0,0,1));
    const lift=clamp(1-pelvis.y.dot(thigh.y));
    const spread=thigh.y.dot(pelvis.x)*s;
    const extension=Math.min(length,.98);
    const hem=hip.clone().lerp(knee,extension).lerp(v(at[`ankle${side}`]),Math.max(0,length-.98));
    const radius=g.thigh*flare*(1-.107*clamp((bones.mass-.45)*2));
    const point=hip.clone();
    const fullness=flare-.95;
    const angle=thigh.x.dot(pelvis.x);
    const sidePull=clamp(spread*1.3+lift*.49);
    // Slack on the forward leg gathers where the thigh pushes out of the hips.
    const sag=(thigh.y.dot(pelvis.z)*.165+spread*.052+.025*s)*(1-.36*clamp((.61-length)*3.5));
    mesh.drape[side==="L"?0:1]=sag;
    const widthLimit=hem.clone().sub(hips).dot(pelvis.x)*s;
    const tight=clamp((radius-widthLimit+.023)/radius);
    const pressed=clamp((.61-length)*3.5);
    mesh.begin(40,side==="L"?Surface.Shorts:Surface.FarShorts,s);
    const rows=mesh.detail==="hero"?28:mesh.detail==="court"?22:18;
    for(let i=0;i<=rows+2;i++){
      const t=Math.min(1,i/rows);
      const open=clamp((t-.14+.131*sidePull)*1.52);
      const free=open*open*(3-2*open);
      const low=1-free;
      const cutback=i===rows+1?.975:i===rows+2?.927:1;
      const belly=hump((t-.36)*2.37);
      const hemRoll=hump((t-1)*19);
      const w=radius*(.965+.043*t+.034*hemRoll)*cutback;
      const d=w*(1.032-.054*t+.059*pressed);
      const centre=waistband.clone().lerp(hem,t);
      const rise=waistband.distanceTo(hips);
      const position=rise/(rise+bones.thigh*length);
      const curved=hip.clone().sub(waistband.clone().lerp(hem,position));
      centre.addScaledVector(curved,Math.min(1,t/position,(1-t)/(1-position))*free*.9);
      const offset=centre.clone().sub(waistband);
      mesh.ring(centre,pelvis,w,d,i>rows?1+.028*(i-rows):t,(x,z,a,p):void=>{
        const u=x*s;
        const inner=Math.min(0,u);
        const seam=clamp(-inner*1.17);
        const slant=t+sag*(u-.35);
        const foldDir=slant+.246*u+.068*u*u;
        const elastic=pleat(foldDir-.476,.064)*hump((u+.38)*1.14);
        const diagonals=pleat(slant-.25-.212*u,.057)*hump((u-.587)*1.6)+.7*pleat(slant-.607+.256*u,.051)*hump((u+.54)*1.43);
        const gather=pleat(slant-.592+.21*u+.061*u*u,.038)*hump((u+.15)*1.3)
          +pleat(slant-.283-.1*u,.042)*hump((u-.651)*2.4);
        const pleated=pleat(u-.57+.37*t+.081*s,.104)*hump((t-.687)*2.2);
        const vertical=pleat(u+.295+.319*t,.154)*hump((t-.7)*1.81)+.54*pleat(u-.58+.126*t,.102)*hump((t-.8)*1.888);
        const folds=g.thigh*((.076+.13*lift)*elastic+.145*diagonals+fullness*.475*vertical+.103*gather+.116*pleated+
          .036*Math.sin(a*8+t*3.97+s)*belly);
        const crotch=low*seam*hump((t-.441)*2.43)*(.018+t*.016);
        const ventRise=vent*hump((a-s*1.57)*2.92);
        const flareY=t*t*(ventRise-.049*inner+.038*Math.sin(a*3+.489*s)+.052*u*lift+sag*(.45+.65*u));
        const lengthOffset=(i===rows+2?.025:0)-flareY;
        const flatten=tight*clamp(angle)*seam;
        point.copy(thigh.x).multiplyScalar(x*(w*(1.-flatten)+folds)).addScaledVector(thigh.z,z*(d+folds))
          .addScaledVector(thigh.y,lengthOffset*bones.thigh*length);
        const hWidth=width+(g.hipWide*1.132-width)*belly;
        const hDepth=depth+(g.hipDeep*1.09-depth)*belly*(z<0?1.25:1);
        // 6/40 of a turn is where the centre seam leaves the front panel. Draw the
        // rest inside the garment, then release it around each thigh near the hem.
        const arc=Math.asin(Math.min(1,Math.max(-1,u)));
        const phase=(arc+.965)*.62;
        const across=Math.sin(phase);
        const inside=clamp(1+(phase+.168)*7);
        const x0=s*(across*(hWidth+folds)-.0012)+offset.dot(pelvis.x)*across*.53;
        const z0=(hDepth+folds*across)*Math.cos(phase)*Math.sign(z)*inside;
        const seamEase=clamp((t-.359+.207*sidePull)*1.66);
        const openX=free*(1-seam)+seam*seamEase;
        p.x=openX*point.dot(pelvis.x)+(1-openX)*(x0-offset.dot(pelvis.x));
        p.y=free*point.dot(pelvis.y)+crotch;
        p.z=free*point.dot(pelvis.z)+low*(z0+z*folds*.34)-spread*.012*belly;
      });
    }
    mesh.end();
  }
}
