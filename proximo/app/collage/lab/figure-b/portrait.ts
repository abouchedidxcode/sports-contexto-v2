import { type Hand, type HandGoal, air, arm, palmed, onHip, onThigh, plant, swing } from "@/collage/moves/goals";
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
  [9,{
    hips:[.099,.986,-.021],pelvis:[-17,0,5],chest:[21,-3,-6],head:[0,1,-4],
    footL:plant(.157,.047,6),footR:plant(.264,-.096,31,5),
    L:hip(.297),R:arm(swing(-6,23),swing(19,-5)),
  }],
  [-8,{
    hips:[-.091,.975,-.012],pelvis:[20,2,-5],chest:[-18,2,4],head:[0,1,2],
    footL:plant(.239,-.053,30),footR:plant(.131,.051,4),
    L:arm(swing(-9,12),swing(23,8)),R:onThigh(.288,.632),
  }],
  [7,{
    hips:[.061,.972,.021],pelvis:[19,1,5],chest:[-27,7,-3],head:[0,-3,1],
    footL:plant(.171,-.072,18),footR:plant(.29,.174,23),
    L:hip(.79),R:hip(.698),
  }],
  [-19,{
    hips:[-.114,.891,-.055],pelvis:[22,2,-7],chest:[-11,8,5],head:[0,3,-1],
    footL:plant(.392,.093,11),footR:plant(.17,-.069,20),
    L:air(.174,-.924,.282,{fingers:[-.026,-1,.27]}),
    R:air(.236,-.593,.411,{shape:"palm",palm:[-.218,-.868,-.562],fingers:[.33,-.29,.763]}),ball:palmed("R"),
  }],
  [6,{
    hips:[-.073,.967,-.01],pelvis:[-19,-2,-6],chest:[22,1,6],head:[0,3,-6],
    footL:plant(.324,-.127,29,10),footR:plant(.164,.043,14),
    L:arm(swing(-16,11),swing(14,12)),R:arm(swing(9,12),swing(38,2),{fingers:[-.32,-.72,.64]}),
  }],
  [-11,{
    hips:[.048,.922,-.058],pelvis:[-14,6,3],chest:[29,16,-6],head:[0,4,1],
    footL:plant(.324,.126,31),footR:plant(.35,-.104,17,8),
    L:onThigh(.404,.726,{fingers:[-.12,-1,.116]}),
    R:air(.45,.014,.462,{elbow:[.339,-1,.401],shape:"point",fingers:[.346,.984,.043],palm:[-.18,-.35,.9]}),
  }],
  [-6,{
    hips:[.074,.979,.014],pelvis:[16,0,4],chest:[-17,2,-3],head:[0,2,3],
    footL:plant(.235,-.102,22),footR:plant(.216,.148,28),
    L:onThigh(.308,.914),R:arm(swing(-6,22),swing(27,6)),
  }],
];

export function portrait(index:number,bones:Bones):Rig {
  const [degrees,key]=studies[index]!;
  const pose=cook({name:"stand",steps:2,loop:false,write(page):void { page.key(0,key); }}).pose(0,bones);
  return viewpoint(pose,degrees);
}
