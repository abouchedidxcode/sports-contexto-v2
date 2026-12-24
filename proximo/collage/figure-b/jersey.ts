import type { Bones, Look, Rig } from "../contract/figure";
import type { Girth } from "../moves/bones";
import { clamp, frame, hump, Loft, mix, rotate, Surface, v } from "./loft";

/** A crease has a narrow trough with a much broader bank on the slack side. */
export function pleat(distance:number,width:number):number {
  const u=distance/width;
  return .53*hump((u+.92)*.68)-hump(u);
}

/** The neck, trapezius and the jersey share rings. The neck and arm openings are dye masks
 * on this continuous surface so the fabric can move up with one raised shoulder. */
export function neckRadius(bones:Bones):number {
  // The photo extends below the chin. Keep a broad seat behind the jaw,
  // including on long, light bodies with a much smaller physical neck.
  return bones.head*(.228+.049*bones.mass);
}

export function jersey(mesh:Loft,rig:Rig,look:Look,g:Girth):void {
  const { at, bones, turn }=rig;
  const top=v(at.neck), waist=v(at.waist), chest=v(at.chest), chin=v(at.head);
  const span=bones.shoulders, neck=neckRadius(bones);
  const high=rotate(turn.chest,0,0,1), low=rotate(turn.hips,0,0,1);

  const neckAxes=frame(chin,top,high);
  const shoulder=v(at.shoulderL).sub(v(at.shoulderR)).normalize();
  const trunk=frame(top,waist,high);
  const acromion=(side:"L"|"R"):readonly [number,number,number]=>{
    const delta=v(at[`shoulder${side}`]).sub(top);
    return [delta.dot(trunk.x),delta.dot(trunk.y)-g.shoulder*.932,delta.dot(trunk.z)];
  };
  const shoulderL=acromion("L"), shoulderR=acromion("R");
  const twist=low.dot(shoulder);
  const left=clamp(.44+(at.elbowL[1]-at.shoulderL[1])/bones.upperArm);
  const right=clamp(.44+(at.elbowR[1]-at.shoulderR[1])/bones.upperArm);
  const pull=(left-right)*.077+twist*.1;
  mesh.tension=pull;
  const loose=look.cut==="baggy"?1:look.cut==="loose"?.76:look.cut==="slim"?.25:.08;
  const mid=bones.chest/(bones.chest+bones.spine);
  const bulge=chest.clone().sub(top.clone().lerp(waist,mid));
  mesh.begin(48,Surface.Shirt);
  for(const [t,w,d] of [[1.03,.01,.01],[1,1.01,.94],[.68,1,.95],[.43,.9,1],[.19,.97,1.07]] as const){
    const start=top.clone().lerp(chin,t);
    mesh.ring(start,neckAxes,neck*w,g.neck*d,-t*.32,(_x,z,a,p):void=>{
      p.z+=g.neck*.105*hump((Math.abs(a)-.46-t*.63)*3)*z;
    });
  }
  const rows=mesh.detail==="hero"?40:mesh.detail==="court"?32:24;
  for(let i=0;i<=rows;i++){
    const t=i/rows;
    const yAxis=frame(top,waist,high.clone().lerp(low,t*t));
    const centre=top.clone().lerp(waist,t).addScaledVector(bulge,hump((t-mid)*1.8));
    const chestVolume=hump((t-.31)*1.91);
    const taper=clamp((t-.35)/.49);
    const bunch=hump((t-.87)/.15);
    const volume=1+.048*loose;
    let w=mix(g.chestWide,g.waistWide,taper)*volume*(1-.064*(1-loose)*hump((t-.16)*3.65))+.011*chestVolume+(.011+.012*loose)*bunch;
    let d=(mix(g.chestDeep,g.waistDeep,taper)*volume+.014*chestVolume+(.009+.011*loose)*bunch);
    const neckRow=Math.round(t*40);
    if(neckRow<5){
      w*=([.61,.81,.933,.986,1] as const)[neckRow]!;
      d*=([.702,.794,.862,.93,.974] as const)[neckRow]!;
    }
    mesh.ring(centre,yAxis,w,d,t,(x,z,a,p):void=>{
      const lateral=Math.abs(x);
      const rise=x>0?left:right;
      const upper=hump(t*2.27);
      const cap=x>0?shoulderL:shoulderR;
      const reach=upper*clamp((lateral-.16)*1.29);
      p.y+=reach*(cap[1]-.042*span+.026*span*x*x)-span*.029*hump((lateral-.494)*2.15)*upper;
      p.z+=cap[2]*reach;
      p.x+=reach*(cap[0]-(x>0?.5:-.5)*span);
      p.y-=span*.039*rise*x*x*hump((t-.262)*4.26);
      p.y+=span*.019*bunch*Math.sin(3*a+5*t);
      const collarbone=hump((t-.09+.059*lateral)*24)*hump((lateral-.37)*2.04);
      const pectoral=hump((x>0?x-.44:x+.44)*2)*hump((t-.35+.07*lateral)*4);
      p.z+=span*z*(.019*collarbone+.035*pectoral-.009*hump(x*13)*chestVolume)*Math.max(0,z);
      // From armpit to waistband, change direction with shoulder pull and twist through the spine.
      const ttl=t+x*pull;
      const sweep=hump((x+.35)*1.19);
      const creases=
        .038*pleat(ttl-.73+.19*x+.14*x*x,.047)*sweep+
        .047*pleat(ttl-.88+.19*x*x-.082*x,.046)*hump((x-.29)*1.07)+
        .036*pleat(ttl-.91-.13*x+.05*x*x,.041)*sweep+
        .019*pleat(ttl-.54+.17*x,.052)*hump((x+.81)*2.45)+
        .023*pleat(x-.703-.27*(t-.51),.102)*hump((t-.52)*3.2)+
        .016*pleat(x+.68+.314*(t-.35),.091)*hump((t-.42)*3.92);
      const flutter=.011*Math.sin(10*a+4.56*t+twist)*bunch;
      const radial=span*((.67+.47*loose)*creases+flutter);
      p.z+=z*radial;
      p.x+=x*radial;
      p.y+=span*hump((t-.975)*16)*.02*(x+.7*z);
    });
  }
  mesh.end();
}
