import { Vector3 } from "three";
import type { Cut, Rig, Side } from "../contract/figure";
import { clamp, frame, hump, Loft, rotate, Surface, v, type Axes } from "./loft";

const lasts:Record<Cut,readonly [top:number, sole:number, width:number, eyelets:number]>={
  belted:[.505,.067,.84,6],short:[.418,.077,.925,5],loose:[.532,.107,1,5],
  baggy:[.49,.119,1.057,4],slim:[.37,.122,.976,4],
};

const shape = [
  [-.26,.012,.73],[-.241,.116,.91],[-.195,.18,1],[-.118,.204,.96],[-.04,.21,.89],
  [.038,.212,.92],[.116,.21,1],[.191,.21,.817],[.276,.212,.65],[.36,.222,.493],
  [.44,.236,.378],[.55,.238,.292],[.648,.218,.258],[.708,.174,.223],[.752,.111,.187],[.772,.046,.156],[.779,.003,.14],
] as const;
const profile=[[-1,0,0],[-.613,.387,0],[-.32,.68,0],[-.16,.84,0],[-.077,.923,0],[-.007,.986,0],[.019,1.02,0],[.031,1.018,0],[.119,1.01,0],[.13,.98,0],[.14,.97,.03],
  [.21,.987,.12],[.32,.97,.35],[.51,.919,.66],[.7,.857,.85],[.87,.7,.958],[.96,.426,.99],[1,0,1]] as const;

/** Rubber sole, rolled leather upper and heel in a single closed last. Coordinates on the last
 * are distance down the foot and height up the vamp, with a fixed transition at the welt. */
export function sneaker(mesh:Loft,rig:Rig,side:Side,cut:Cut):void {
  const q=rig.turn[`ankle${side}`], ankle=v(rig.at[`ankle${side}`]), outside=side==="L"?1:-1;
  const [top,sole,width,eyelets]=lasts[cut], length=rig.bones.foot*.978;
  const back=rotate(q,0,0,1), up=rotate(q,0,1,0), right=rotate(q,1,0,0);
  // Turn the sole slightly toward the lens, but flex its toe independently on push-off.
  const toeAxis=rotate(rig.turn[`toe${side}`],0,0,1);
  const curl=Math.atan2(toeAxis.dot(up),toeAxis.dot(back));
  const tilt=.083;
  const front=back.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(up,-Math.sin(tilt));
  const rise=up.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(back,Math.sin(tilt));
  const base=ankle.clone().addScaledVector(up,-rig.bones.ankle+length*.033);
  const at=(x:number,y:number,z:number):Vector3=>base.clone().addScaledVector(right,x*length)
    .addScaledVector(rise,y*length).addScaledVector(front,z*length);
  const axes:Axes={x:right,y:rise,z:front};
  const height=(t:number,h:number):number=>h*(top*.74+.028*hump((t-.114)*9))+.022;
  const rocker=(t:number):number=>Math.max(0,t-.56)**2*.51+.392*Math.min(t,0)**2;
  // Sweep each horizontal loop around the perimeter, retaining the angular coordinates for panel seams.
  mesh.begin(32,Surface.Shoe);
  for(const [t,widthFactor,lift] of profile){
    const centre=at(0,0,0);
    mesh.ring(centre,axes,1,1,t,(_sx,_sz,a,p):void=>{
      const index=Math.round(Math.abs(a)*16/Math.PI);
      const [z,w,h]=shape[16-index]!;
      const shrink=.997-.025*lift;
      const taper=1+(.132*hump((z-.292)*3.2)-.095)*lift;
      const arc=index===16||index===0?0:Math.sign(a);
      const heelInset=.01*hump((z-.034)*6.85);
      p.x=length*(arc*widthFactor*(w-heelInset)*width*.93*taper-outside*.024*hump((z-.68)*3));
      p.z=length*z*shrink;
      const start=t<0?.0016*hump((t+.316)*4.5):t<.13?sole*t/.13:sole;
      p.y=length*(start+height(z,h)*lift+rocker(z));
      if(t===1) p.x=-length*outside*.024*hump((z-.68)*3);
      if(z>.36&&curl!==0){
        const a=curl*clamp((z-.36)*6.8);
        const dy=p.y-length*.102,dz=p.z-length*.431;
        p.z+=dz*(Math.cos(a)-1)-dy*Math.sin(a);
        p.y+=dz*Math.sin(a)+dy*(Math.cos(a)-1);
      }
    });
  }
  mesh.end();

  const tongueTop=height(.116,1)+sole+.045;
  const tongueBase=at(0,.18,.50), tip=at(0,tongueTop,.133);
  const tongueAxes=frame(tongueBase,tip,rise.clone().add(front));
  mesh.begin(14,Surface.Tongue);
  for(const [t,w] of [[0,.08],[.24,.108],[.77,.117],[.919,.131],[.97,.121],[1,.082],[1.005,.005]] as const){
    mesh.ring(tongueBase.clone().lerp(tip,t),tongueAxes,length*w,length*.034,t);
  }
  mesh.end();

  for(let i=0;i<eyelets;i++){
    const t=.074+.741*i/(eyelets-1);
    const centre=tongueBase.clone().lerp(tip,t).addScaledVector(tongueAxes.z,length*.056);
    const laceAxes=frame(centre,centre.clone().add(right),tongueAxes.z);
    mesh.begin(6,Surface.Lace);
    for(let j=-3;j<=3;j++){
      const u=j/3;
      const origin=centre.clone().addScaledVector(right,length*u*.147)
        .addScaledVector(tongueAxes.z,-length*u*u*.063).addScaledVector(tongueAxes.y,length*u*(i%2?.017:-.017));
      mesh.ring(origin,laceAxes,length*.013,length*.013,u);
    }
    mesh.end();
  }
}
