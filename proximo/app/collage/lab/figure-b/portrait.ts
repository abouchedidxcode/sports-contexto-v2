import { type Hand, type HandGoal, air, arm, gripped, onBall, onHip, onThigh, plant, swing } from "@/collage/moves/goals";
import { cook } from "@/collage/moves/recipe";
import type { Key } from "@/collage/moves/track";
import type { Bones, Rig } from "@/collage/contract/figure";
import { viewpoint } from "./angle";

function hip(front:number):Hand{
  const grip=onHip({fingers:[-.32,-.43,1],elbow:[.95,.0,-.26]});
  return (side,ground):HandGoal=>({...grip(side,ground),at:[1.074,.25,front]});
}

// Seven different balances and shoulder lines, expressed as IK goals, not screen coordinates.
const studies:readonly [yaw:number,key:Key][]=[
  [23,{
    hips:[.099,.986,-.021],pelvis:[-3,0,5],chest:[-8,-3,-4],head:[0,1,-4],
    footL:plant(.157,.047,6),footR:plant(.264,-.096,31,5),
    L:hip(.621),R:arm(swing(-6,23),swing(19,-5)),
  }],
  [-19,{
    hips:[-.091,.975,-.012],pelvis:[5,2,-5],chest:[-7,2,4],head:[0,1,2],
    footL:plant(.239,-.053,30),footR:plant(.131,.051,4),
    L:arm(swing(2,13),swing(21,7)),R:hip(.45),
  }],
  [18,{
    hips:[.061,.972,.021],pelvis:[8,1,5],chest:[-4,7,-3],head:[0,-3,1],
    footL:plant(.171,-.072,18),footR:plant(.29,.174,23),
    L:hip(.496),R:hip(.81),
  }],
  [-27,{
    hips:[-.114,.957,-.055],pelvis:[9,2,-7],chest:[-6,8,5],head:[0,3,-1],
    footL:plant(.392,.093,11),footR:plant(.17,-.069,20),
    L:air(.174,-.924,.282,{fingers:[-.026,-1,.27]}),
    R:onBall(.513,.95,.35,{fingers:[-.135,-.36,1]}),ball:gripped(-.754,-.941,.483),
  }],
  [14,{
    hips:[-.073,.967,-.01],pelvis:[-10,-2,-6],chest:[11,1,6],head:[0,3,-6],
    footL:plant(.324,-.127,29,10),footR:plant(.164,.043,14),
    L:arm(swing(-11,9),swing(17,10)),R:hip(.849),
  }],
  [-21,{
    hips:[.048,.901,-.058],pelvis:[-9,6,3],chest:[4,13,-6],head:[0,4,1],
    footL:plant(.329,.13,29),footR:plant(.294,-.104,14,9),
    L:onThigh(.342,.701,{fingers:[-.12,-1,.116]}),
    R:arm(swing(3,31),swing(28,17),{shape:"open",fingers:[.3,-.84,.31],palm:[-.84,-.16,.45]}),
  }],
  [-15,{
    hips:[.074,.979,.014],pelvis:[6,0,4],chest:[-6,2,-3],head:[0,2,3],
    footL:plant(.235,-.102,22),footR:plant(.216,.148,28),
    L:arm(swing(3,22),swing(9,2)),R:arm(swing(-9,14),swing(25,11)),
  }],
];

export function portrait(index:number,bones:Bones):Rig {
  const [degrees,key]=studies[index]!;
  const pose=cook({name:"stand",steps:2,loop:false,write(page):void { page.key(0,key); }}).pose(0,bones);
  return viewpoint(pose,degrees);
}
