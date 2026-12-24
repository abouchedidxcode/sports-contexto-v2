import type { Look, Paint } from "@/collage/contract/figure";
import { bonesFor } from "@/collage/moves/bones";
import { air } from "@/collage/moves/goals";
import { openRig } from "@/collage/moves/rig";
import { solve } from "@/collage/moves/solve";
import { Sheet } from "@/collage/moves/track";
export const look:Look={id:"michael-jordan",height:198,weight:98,source:"profile",hand:"R",style:"flyer",cut:"loose",gear:[]};
export const paint:Paint={skin:null,jersey:"#ef351e",trim:"#16131a",piping:"#faf1d9",code:"CHI"};
const bones=bonesFor(look);
const sheet=new Sheet(bones);
sheet.key(0,{
    hips:[-.03,.701,-.08],pelvis:[5,0,-4],chest:[24,24,13],head:[7,0,2],
    L:air(.878,-.42,.28,{fingers:[.96,-.306,.014],palm:[-.4,-.77,.47],shape:"open"}),
    R:air(.65,-.627,.334,{fingers:[.64,-.67,.232],palm:[-.661,-.54,-.92],shape:"open"}),
    footL:sheet.plant("L",.772,.121,46),footR:sheet.plant("R",.76,.246,19),
});
export const rig=openRig(undefined,bones);
solve(sheet.done(1,false),0,bones,{x:0,y:0,z:0},rig);
