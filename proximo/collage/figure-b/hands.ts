import { Vector3 } from "three";
import type { HandShape, Rig, Side } from "../contract/figure";
import { BALL_RADIUS } from "../moves/bones";
import { clamp, frame, hump, Loft, rotate, Surface, v, type Axes } from "./loft";

type Gesture = readonly [spread:number,base:number,middle:number,tip:number,thumb:number,opposition:number];
const gestures:Record<HandShape,Gesture>={
  relaxed:[.257,.193,.583,1.07,.662,.282],
  open:[.827,-.056,.035,.214,1.16,.249],
  flat:[.346,0,.054,.156,.948,.189],
  hold:[.72,.28,.61,.89,.88,.68],
  palm:[1.12,.23,.52,.87,.97,.58],
  point:[.21,1.24,2.99,4.32,.54,.94],
  fist:[.08,1.38,2.94,4.31,.28,1.09],
  grip:[.16,.81,2.32,3.67,.55,1.32],
};
const lengths = [.369,.456,.497,.443];
const widths = [.044,.051,.053,.052];
const fingerProfile = [
  [-.146,.61],[.008,1.09],[.25,.946],[.412,.934],[.486,1.073],[.58,.898],[.713,.818],
  [.769,.885],[.86,.79],[.94,.74],[.986,.53],[1.01,.16],
] as const;

/** A knuckle and three phalanges. Each section follows the tangent halfway through a bend. */
function digit(mesh:Loft,base:Vector3,dir:Vector3,palm:Vector3,bends:number[],length:number,radius:number,ball:Vector3|null):void {
  const cross=palm.clone().cross(dir).normalize();
  const axes:Axes={x:cross,y:dir.clone(),z:palm.clone()};
  const centre=base.clone(), move=new Vector3(),contact=base.clone();
  let last=0, prev=0;
  mesh.begin(9,Surface.Finger);
  for(const [t,r] of fingerProfile){
    if(mesh.detail!=="hero"&&(t===.25||t===.713||t===.86)) continue;
    const index=t<.47?0:t<.768?1:2;
    const curl=bends[index]!;
    const a=t===.486||t===.769 ? (prev+curl)/2 : curl;
    axes.y.copy(dir).multiplyScalar(Math.cos(a)).addScaledVector(palm,Math.sin(a));
    axes.z.crossVectors(axes.y,cross);
    move.copy(dir).multiplyScalar(Math.cos(prev)).addScaledVector(palm,Math.sin(prev));
    centre.addScaledVector(move,(t-last)*length);
    // The pads turn in to meet the ball. Blend up from each knuckle so the
    // contact does not move the fingers away from their roots on the palm.
    contact.copy(centre);
    if(ball){
      const offset=move.subVectors(centre,ball);
      const distance=offset.length();
      const pinch=clamp((.135-Math.abs(distance-BALL_RADIUS))/.072);
      contact.addScaledVector(offset,clamp(t*1.89)*pinch*((BALL_RADIUS+radius*.78)/distance-1));
    }
    mesh.ring(contact,axes,r*radius,r*radius*(t>.88?.85:1.09),t);
    last=t;
    prev=curl;
  }
  mesh.end();
}

export function hand(mesh:Loft,rig:Rig,side:Side,wristRadius:number):void {
  const q=rig.turn[`wrist${side}`], wrist=v(rig.at[`wrist${side}`]);
  const shape=rig[`hand${side}`], sign=side==="L"?1:-1;
  const length=rig.bones.hand;
  const down=rotate(q,0,-1,0), forward=rotate(q,-sign,0,0);
  // Relaxed fingers trail the thigh. Pronation brings the thumb forward of the index.
  if(shape==="relaxed") forward.applyAxisAngle(down,sign*(side==="L"?.426:.638));
  const ball=(shape==="palm"||shape==="hold")&&rig.ball&&(rig.ball.held===side||rig.ball.held==="both")?v(rig.ball.at):null;
  if(ball&&shape==="hold"){
    // The solver aims the wrist at the ball. Tip the palm so its centre, half
    // a hand further on, is tangent to the leather instead of pointing away.
    const centre=ball.clone().sub(wrist);
    const distance=centre.length();
    const angle=Math.atan2(centre.dot(forward),centre.dot(down));
    const contact=Math.acos(clamp(length*.52/distance));
    const bend=Math.max(-.584,Math.min(.584,angle-contact));
    down.multiplyScalar(Math.cos(bend)).addScaledVector(forward,Math.sin(bend));
  }
  const axes=frame(wrist,wrist.clone().add(down),forward);
  axes.x.multiplyScalar(sign);
  const {x,y,z}=axes;
  const [spread,bend,curl,tip,abduct,oppose]=gestures[shape];
  const scale=.94+.17*rig.bones.mass;
  const r=wristRadius/length;
  mesh.begin(20,Surface.Skin);
  for(const [t,w,d] of [[-.055,r*.7,r*.56],[.01,r*1.14,r*.85],[.14,.197,.12],[.29,.224,.117],
    [.398,.226,.11],[.451,.219,.103],[.49,.207,.083],[.514,.159,.052],[.529,.091,.022]] as const){
    const centre=wrist.clone().addScaledVector(y,t*length);
    mesh.ring(centre,axes,w*length,d*length,t,(sx,sz,_a,p):void=>{
      // Four bony ridges on the back of the hand converge at the wrist.
      const outside=Math.max(0,-sz);
      const knuckle=Math.pow(.5-.5*Math.cos(p.x*58/length),2);
      const swell=hump((t-.443)*8.4)*knuckle;
      const tendon=hump((t-.31)*4.86)*knuckle;
      const thenar=hump((sx-.564)*1.83)*hump((t-.291)*4.76);
      p.y+=length*(.032*sx-.049*sx*sx+.022*swell)*t*2;
      p.z+=length*(.043*sx*sx+.057*thenar*Math.max(sz,0)-outside*(.024*swell+.013*tendon));
    });
  }
  mesh.end();

  for(let i=0;i<4;i++){
    const u=i-1.5;
    const spreadAngle=(.24*u+(i===3?-.056:0))*spread;
    const base=wrist.clone().addScaledVector(x,length*u*.105).addScaledVector(y,length*(.454+.019*u-.013*u*u))
      .addScaledVector(z,length*.014*u*u);
    const dir=y.clone().multiplyScalar(Math.cos(spreadAngle)).addScaledVector(x,Math.sin(spreadAngle));
    const offset=(shape==="relaxed"?.136:shape==="open"?.054:.017)*-u;
    const bends=shape==="point"&&i===3 ? [-.07,.017,.053] : [bend+offset,curl+offset,tip+offset];
    digit(mesh,base,dir,z,bends,length*lengths[i]!,length*widths[i]!*scale,ball);
  }

  const thumbBase=wrist.clone().addScaledVector(y,length*.239).addScaledVector(x,length*.122).addScaledVector(z,length*.055);
  const dir=x.clone().multiplyScalar(Math.sin(abduct)).addScaledVector(y,Math.cos(abduct));
  const folded=shape==="point"||shape==="fist"||shape==="grip";
  const toward=folded ? z.clone().addScaledVector(x,-.72).normalize() : z;
  digit(mesh,thumbBase,dir,toward,[oppose*.72,oppose*.97,oppose+(folded?.77:.12)],length*.457,length*.066*scale,ball);
}
