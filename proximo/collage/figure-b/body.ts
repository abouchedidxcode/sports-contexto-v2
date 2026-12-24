import { Vector3 } from "three";
import type { Look, Rig } from "../contract/figure";
import { frame, hump, Loft, rotate, Surface, v } from "./loft";

type Profile = [number, number, number?][];
function tube(mesh: Loft, a: Vector3, b: Vector3, kind: Surface, size: number, profile: Profile): void {
  const axes = frame(a, b);
  mesh.begin(20, kind);
  for (const [t, w, d] of profile) mesh.ring(a.clone().lerp(b, t), axes, size*w, size*(d ?? w), t);
  mesh.end();
}

export function body(mesh: Loft, rig: Rig, look: Look): void {
  mesh.clear();
  const { at, bones, turn } = rig, { shoulders: span, mass } = bones;
  const muscle = span * (.12 + .076 * mass);
  const hips = v(at.hips), top = v(at.neck), waist = v(at.waist);
  tube(mesh, top, v(at.head), Surface.Skin, span, [[-.4,.27],[0,.21],[.6,.18],[1,.17],[1.02,0]]);
  const axes = frame(top, waist, rotate(turn.chest,0,0,1));
  mesh.begin(36,Surface.Shirt);
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const width = span * (.41 + .115 * hump((t-.29)/.51) + .04 * hump((t-.87)/.15));
    mesh.ring(top.clone().lerp(waist,t),axes,width,span*(.26+.07*hump((t-.35)/.4)),t,
      (x,z,a,p): void => {
        p.y += span * .07 * x*x * (1-t);
        const fold = .023 * span * hump((t-.8)/.32) * Math.sin(33*t - 5*x);
        p.z += z*fold;
        p.x += x*fold;
      });
  }
  mesh.end();
  tube(mesh, waist, hips, Surface.Waist, span, [[-.05,.40,.27],[.2,.42,.30],[.95,.5,.31],[1.35,.41,.23],[1.5,.05,.05]]);
  for (const side of ["L","R"] as const) {
    const sign = side === "L" ? 1 : -1;
    const shoulder = v(at[`shoulder${side}`]), elbow = v(at[`elbow${side}`]), wrist = v(at[`wrist${side}`]);
    const hip = v(at[`hip${side}`]), knee = v(at[`knee${side}`]), ankle = v(at[`ankle${side}`]);
    tube(mesh,shoulder,elbow,Surface.Skin,muscle,[
      [-.23,0],[-.19,.61],[-.12,.91],[.04,1.11],[.2,1.12],[.35,.99],[.52,.91,1.04],[.65,.86,1.01],[.8,.71],[.97,.61],[1.1,.42],[1.14,0],
    ]);
    tube(mesh,elbow,wrist,Surface.Skin,muscle,[
      [-.14,0],[-.08,.49],[.01,.67],[.18,.78],[.31,.77],[.6,.57],[.89,.43],[1,.44],[1.07,0],
    ]);
    const hand = wrist.clone().addScaledVector(frame(elbow,wrist).y,bones.hand);
    tube(mesh,wrist,hand,Surface.Skin,muscle,[[-.05,0],[0,.45],[.24,.52,.86],[.5,.49,.88],[.9,.25,.57],[1,0]]);
    tube(mesh,hip,knee,Surface.Skin,muscle,[[0,1.51],[.4,1.48],[.6,1.37],[.81,1.08],[.92,.94],[1,.92],[1.1,.6],[1.14,0]]);
    tube(mesh,knee,ankle,Surface.Skin,muscle,[[-.12,0],[-.06,.77],[.02,.88],[.15,.78],[.32,.95],[.42,.94],[.53,.82],[.77,.56],[.95,.49],[1,.5],[1.08,0]]);
    tube(mesh,knee,ankle,Surface.Sock,muscle,[[.63,.75],[.65,.78],[.78,.64],[.92,.59],[1.06,.66]]);
    tube(mesh,hip.clone().lerp(waist,.84),knee,Surface.Shorts,span,[[-.06,.23,.25],[.24,.31,.34],[.49,.32,.33],[.77,.35,.36],[.79,.31,.32]]);
    const toe = v(at[`toe${side}`]);
    const shoe = ankle.clone().lerp(toe,.35);
    const dir = new Vector3(sign*.51,0,1).normalize();
    const basis = frame(shoe,shoe.clone().add(dir),new Vector3(0,1,0));
    mesh.begin(24,Surface.Shoe);
    for(const [t,w,d] of [[-.48,.04,.05],[-.36,.22,.31],[0,.24,.27],[.26,.26,.16],[.48,.22,.13],[.56,0,0]] as const) {
      mesh.ring(shoe.clone().addScaledVector(dir,t*bones.foot),basis,w*bones.foot,d*bones.foot,t,
        (_x,_z,_a,p):void=>{p.z+=d*bones.foot+ankle.y-shoe.y-bones.ankle;});
    }
    mesh.end();
  }
  mesh.finish();
}
