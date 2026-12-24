import type { Look, Rig, Side } from "../contract/figure";
import type { Girth } from "../moves/bones";
import { frame, hump, Loft, rotate, Surface, v } from "./loft";

export const eras={belted:0,short:1,loose:2,baggy:3,slim:4} as const;

/** The knit follows the calf. A return at the top edge leaves a narrow cast shadow. */
export function socks(mesh:Loft,rig:Rig,side:Side,look:Look,g:Girth):void {
  const {at,turn}=rig;
  const knee=v(at[`knee${side}`]), ankle=v(at[`ankle${side}`]);
  const axes=frame(knee,ankle,rotate(turn[`knee${side}`],0,0,1));
  const high=look.gear.includes("longSocks");
  const start=high?.187:look.cut==="short"?.381:look.cut==="belted"?.477:look.cut==="slim"?.712:look.cut==="loose"?.552:.656;
  mesh.begin(20,Surface.Sock);
  for(const [t,r] of [[0,.877],[.006,1.024],[.036,1.026],[.113,1.012],[.191,1.031],[.221,1.023],[.35,1.024],
     [.484,1.022],[.61,1.023],[.711,1.091],[.743,1.045],[.781,1.117],[.848,1.053],[.961,1.067],[1.04,1.068]] as const){
    const station=start+(1.038-start)*t;
    const centre=knee.clone().lerp(ankle,station);
    const belly=hump((station-.36)*2.296);
    const radius=r*(g.ankle*1.058+(g.calf*1.104-g.ankle*1.058)*belly);
    centre.addScaledVector(axes.z,-g.knee*(belly*.121+.022));
    mesh.ring(centre,axes,radius,radius*1.073,t,(x,z,_a,p):void=>{
      p.y+=g.ankle*.071*x*hump((t-.766)*5.23);
      p.z-=g.ankle*.06*hump((t-.743)*12.5)*z;
    });
  }
  mesh.end();
}

export function tape(mesh:Loft,rig:Rig,side:Side,g:Girth):void {
  const elbow=v(rig.at[`elbow${side}`]), wrist=v(rig.at[`wrist${side}`]);
  const axes=frame(elbow,wrist,rotate(rig.turn[`elbow${side}`],0,0,1));
  mesh.begin(18,Surface.Band);
  for(const [t,r] of [[-.03,.92],[0,1.257],[.06,1.294],[.31,1.269],[.785,1.213],[.956,1.242],[1,1.217],[1.06,.889]] as const){
    const centre=wrist.clone().addScaledVector(axes.y,(t-1.3)*g.wrist*1.51);
    mesh.ring(centre,axes,g.wrist*r,g.wrist*r,t,(_x,z,a,p):void=>{
      p.y+=g.wrist*(.049*Math.sin(a*4)+.061*z);
    });
  }
  mesh.end();
}
