import type { Cut, Rig } from "../contract/figure";
import type { Girth } from "../moves/bones";
import { clamp, frame, hump, Loft, rotate, Surface, v } from "./loft";
import { pleat } from "./jersey";

export const lengths:Record<Cut,readonly [leg:number,flare:number,band:number,vent:number]>={
  belted:[.42,1.09,.048,.074],short:[.329,1.05,.033,.127],loose:[.723,1.28,.044,.169],
  baggy:[1.076,1.394,.052,.089],slim:[.688,1.113,.041,.129],
};

/** A single waistband above two joined half-patterns. Each begins flat at the centre
 * seam, then opens into a flared cylinder on the axis of that thigh. */
export function shorts(mesh:Loft,rig:Rig,cut:Cut,g:Girth):void {
  const { at, bones, turn }=rig;
  const hips=v(at.hips), waist=v(at.waist);
  const pelvis=frame(waist,hips,rotate(turn.hips,0,0,1));
  const [length,flare,band,vent]=lengths[cut];
  const waistband=waist.clone().addScaledVector(pelvis.y,band*.48);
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
    const hem=hip.clone().lerp(knee,extension).lerp(v(at[`ankle${side}`]),Math.max(0,length-1));
    const radius=g.thigh*flare;
    const point=hip.clone();
    const fullness=flare-.95;
    mesh.begin(40,Surface.Shorts,s);
    for(let i=0;i<=30;i++){
      const t=Math.min(1,i/28);
      const open=clamp((t-.012)*1.23);
      const free=open*open*(3-2*open);
      const low=1-free;
      const cutback=i===29?.975:i===30?.927:1;
      const belly=hump((t-.36)*2.37);
      const hemRoll=hump((t-.971)*39);
      const w=radius*(.95+.052*t+.034*hemRoll)*cutback;
      const d=w*(1.005-.102*t);
      const centre=waistband.clone().lerp(hem,t);
      const rise=waistband.distanceTo(hips);
      const position=rise/(rise+bones.thigh*length);
      const curved=hip.clone().sub(waistband.clone().lerp(hem,position));
      centre.addScaledVector(curved,Math.min(1,t/position,(1-t)/(1-position))*free*.9);
      const offset=centre.clone().sub(waistband);
      mesh.ring(centre,pelvis,w,d,i>28?1+.028*(i-28):t,(x,z,a,p):void=>{
        const u=x*s;
        const inner=Math.min(0,u);
        const seam=1-hump(inner);
        const foldDir=t+.246*u+.068*u*u;
        const elastic=pleat(foldDir-.476,.064)*hump((u+.38)*1.14);
        const diagonals=pleat(t-.25-.212*u,.057)*hump((u-.587)*1.6)+.7*pleat(t-.607+.256*u,.051)*hump((u+.54)*1.43);
        const vertical=pleat(u+.295+.319*t,.154)*hump((t-.7)*1.81)+.54*pleat(u-.58+.126*t,.102)*hump((t-.8)*1.888);
        const folds=g.thigh*((.091+.119*lift)*elastic+.127*diagonals+fullness*.38*vertical+
          .036*Math.sin(a*8+t*3.97+s)*belly);
        const crotch=low*seam*(.035+t*.148);
        const ventRise=vent*hump((a-s*1.57)*2.92);
        const flareY=t*t*(ventRise+.083*inner+.038*Math.sin(a*3+.489*s)+.052*u*lift);
        const lengthOffset=(i===30?.025:0)-flareY;
        point.copy(thigh.x).multiplyScalar(x*(w+folds)).addScaledVector(thigh.z,z*(d+folds))
          .addScaledVector(thigh.y,lengthOffset*bones.thigh*length);
        const hWidth=width+(g.hipWide*1.14-width)*belly;
        const hDepth=depth+(g.hipDeep*1.12-depth)*belly*(z<0?1.25:1);
        const half=(Math.max(0,u)+1)*.5;
        const across=u<0 ? .5*(1+u)*(.64+.36*z*z) : half;
        const projection=Math.sqrt(Math.max(0,1-across*across));
        const x0=s*across*hWidth+offset.dot(pelvis.x)*across*.72;
        const z0=hDepth*projection*Math.sign(z)*clamp(Math.abs(z)*(u<0?1.65:5.1));
        p.x=free*point.dot(pelvis.x)+low*(x0+x*folds-offset.dot(pelvis.x));
        p.y=free*point.dot(pelvis.y)+crotch;
        p.z=free*point.dot(pelvis.z)+low*(z0+z*folds)-spread*.012*belly;
      });
    }
    mesh.end();
  }
}
