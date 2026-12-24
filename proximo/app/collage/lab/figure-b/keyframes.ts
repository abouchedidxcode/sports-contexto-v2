import type { Bones, MoveName, Rig } from "@/collage/contract/figure";
import { air, flying, gripped, onBall, palmed } from "@/collage/moves/goals";
import { cook } from "@/collage/moves/recipe";
import type { Key } from "@/collage/moves/track";
import { viewpoint } from "./angle";

/** A few key drawings for studying the silhouette of the finishes. Each uses the
 * moves solver, including IK, a ball contact and the same player measurements. */
const keys:Partial<Record<MoveName,Key>>={
  dunk:{
    hips:[0,1,0],lift:.97,pelvis:[14,4,12],chest:[18,0,18],head:[0,0,14],
    R:air(.46,.9,-.1,{palm:[.2,.35,1],fingers:[.35,.9,-.3],shape:"palm",elbow:[1,.2,-.3]}),
    L:air(.9,.14,.3,{shape:"open",fingers:[1,.3,.2],palm:[0,-1,.3]}),ball:palmed("R",0),
    footR:flying(.198,-.383,.167,32,10,{knee:[.58,.31,1]}),footL:flying(.038,-.558,-.598,44),
  },
  hook:{
    hips:[0,1,0],lift:.37,pelvis:[22,3,-4],chest:[41,-5,-6],head:[0,-6,-2],
    footL:flying(.121,-.947,-.243,36,8),footR:flying(.096,-.401,.498,23,17,{knee:[-.14,.56,.71]}),
    R:air(.412,1.19,.122,{palm:[-.45,.79,.16],fingers:[.94,.489,.126],elbow:[.91,.26,-.23],shape:"palm"}),
    L:air(.477,.274,.63,{shape:"open",fingers:[.73,.337,.197],palm:[.04,.138,.682],elbow:[.62,-.231,.347]}),
    ball:palmed("R",37),
  },
  tomahawk:{
    hips:[0,1,0],lift:.964,pelvis:[-22,8,-19],chest:[-31,-9,-18],head:[0,3,-3],
    footL:flying(.243,-.524,-.62,37,14),footR:flying(.319,-.411,.201,33,18,{knee:[.69,.18,.831]}),
    R:air(.473,.779,-.518,{shape:"palm",palm:[.38,.847,.201],fingers:[-.791,.38,-.51],elbow:[.72,1,.12]}),
    L:air(.722,-.48,.278,{shape:"open",palm:[.42,-.38,.77],fingers:[.724,-.478,.093]}),
    ball:palmed("R",-76),
  },
  slam:{
    hips:[0,1,0],lift:.512,pelvis:[-6,7,-1],chest:[4,-7,-6],head:[0,-4,-4],
    footL:flying(.208,-.684,-.31,36,11),footR:flying(.174,-.765,.24,28,9,{knee:[.38,.261,.83]}),
    L:onBall(.954,-.12,.362,{behind:true,fingers:[-.13,.968,.382],elbow:[.74,.58,.086]}),
    R:onBall(.939,-.127,.428,{behind:true,fingers:[-.13,.968,.382],elbow:[.767,.62,.12]}),
    ball:gripped(-.107,2.204,.321,-11),
  },
};

export function keyDrawing(name:MoveName,bones:Bones,angle:number):Rig|null{
  const key=keys[name];
  if(!key) return null;
  const recipe=cook({name,steps:2,travels:true,loop:false,write(page):void{page.key(0,key);}});
  return viewpoint(recipe.pose(0,bones),angle);
}
