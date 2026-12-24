import { air, flying, gripped, loose, onBall, palmed, plant, type Hand } from "@/collage/moves/goals";
import { cook } from "@/collage/moves/recipe";
import type { Vec3 } from "@/collage/contract/figure";

// The shoulder carries the arm down across the ribs and then up along
// a long arc. The palm and ball turn with the wrist, never the screen.
function swing(degrees:number,front:number,reach=.98):Hand {
  const a=degrees*Math.PI/180,x=Math.sin(a),y=-Math.cos(a);
  return air(reach*x,reach*y,front,{
    shape:"palm",fingers:[x,y,.068],palm:[y,-x,.42],elbow:[x-.23*y,y+.23*x,-.22],
  });
}
const fan=(fingers:Vec3):Hand=>air(.74,-.31,.37,{shape:"open",fingers,palm:[0,-1,.31]});
const rise=1.06;
export const windmill=cook({
  name:"windmill",steps:29,travels:true,loop:false,beats:{leave:8,slam:16,land:23},
  write(page):void{
    page.from(-1.36,.6).key(0,{
      hips:[0,.857,0],lift:0,pelvis:[-18,8,7],chest:[12,14,-7],head:[0,2,4],
      footL:plant(.19,.12,4),footR:flying(.04,-.56,-.52,30),
      ball:gripped(-.29,-.28,.675),L:onBall(1,.21,.32),R:onBall(.86,-.35,.21),
    });
    page.from(-.874,.34).key(3,{
      hips:[0,.823,0],pelvis:[15,7,-4],chest:[-17,8,9],head:[0,1,-4],
      footR:plant(.184,.17,7),footL:flying(.18,-.44,-.16,27),
      ball:gripped(-.42,.068,.631),
    });
    page.from(-.49,.13).key(5,{
      hips:[0,.75,.063],pelvis:[22,14,2],chest:[4,20,5],head:[0,6,-2],
      footL:plant(.17,.036,-15),footR:flying(.186,-.56,-.49,6),
      ball:gripped(.17,-.082,.794),R:onBall(.8,-.38,.21),L:onBall(1,.35,.28),
    });
    page.from(-.49,.13).key(7,{
      hips:[.043,.674,.027],pelvis:[16,18,6],chest:[25,24,11],
      footR:plant(.21,.09,18),ball:gripped(.41,.042,.714),R:onBall(1,-.37,.54),
    });
    page.key(8,{
      hips:[.13,1.017,-.08],lift:0,pelvis:[25,3,7],chest:[32,-2,12],head:[0,-7,-4],
      footR:plant(.21,.09,18,38),footL:plant(.17,.036,-15,44),
      ball:gripped(.37,.39,.739),R:onBall(1,-.1,.32),L:onBall(.883,.07,.34),
    });
    page.from(-.34,.06).key(9,{
      hips:[0,1,0],lift:.31,pelvis:[29,2,7],chest:[33,0,11],head:[0,-6,6],
      footR:flying(-.072,-.867,-.345,42),footL:flying(.194,-.65,.25,37),
      ball:palmed("R"),R:air(-.49,-.39,.617,{shape:"palm",fingers:[-.66,-.44,.29],palm:[-.38,.821,.23]}),
      L:air(.557,.16,.661,{shape:"open",fingers:[.532,.22,.72]}),
    });
    page.from(-.16,0).key(10,{
      hips:[0,1,0],lift:.628,pelvis:[19,0,7],chest:[14,-4,9],
      R:swing(-24,.632,.66),L:air(.517,.364,.592,{shape:"open",palm:[-.672,.157,.39],fingers:[.8,.46,.281]}),
    });
    page.key(11,{
      lift:.821,pelvis:[12,-5,5],chest:[-6,-5,2],
      R:swing(17,.41,.837),L:air(.62,.15,.448,{shape:"open",fingers:[.865,.22,.381]}),
      footL:flying(.362,-.321,.31,31,19,{knee:[.6,.58,.851]}),footR:flying(.095,-.721,-.497,39),
    });
    page.from(0,0).key(12,{
      hips:[0,1,0],lift:.965,pelvis:[1,-2,1],chest:[-15,-8,-7],head:[0,-4,4],
      R:swing(55,-.088),L:fan([.72,-.22,.416]),
    });
    page.key(13,{
      lift:rise,pelvis:[-13,3,-4],chest:[-23,-6,-14],R:swing(93,-.129,1.072),
      footL:flying(.317,-.293,-.039,36,17,{knee:[.66,.51,.831]}),footR:flying(-.06,-.484,-.644,43),
    });
    page.key(14,{
      lift:rise+.052,pelvis:[-21,4,-3],chest:[-22,-5,-11],head:[0,-8,-5],
      R:air(.924,.687,-.122,{fingers:[.55,.886,.071],palm:[-.89,.56,.24],elbow:[1,.14,-.28],shape:"palm"}),L:air(.64,-.618,.31,{shape:"open",fingers:[.49,-.712,.298],palm:[-.35,-.3,.63]}),
    });
    page.key(15,{
      lift:rise+.069,pelvis:[-12,-2,4],chest:[-9,-8,8],head:[0,-7,6],
      ball:palmed("R",114),R:air(.465,1.234,.085,{fingers:[.871,.522,.115],palm:[-.5,.86,.193],elbow:[1,.08,-.22],shape:"palm"}),footL:flying(.296,-.517,-.328,37),footR:flying(.02,-.609,-.669,47),
    });
    page.key(16,{
      lift:rise,ball:loose([-.446,3.05,-.13],144),chest:[7,14,7],head:[0,7,4],
      R:air(.159,1.178,-.354,{fingers:[-.03,.86,-.52],palm:[-.42,-.7,-.83],shape:"grip"}),
      L:air(.632,-.465,.169,{shape:"open"}),
    });
    page.key(17,{lift:.974,ball:loose([-.446,2.696,-.132],171)});
    page.key(19,{lift:.68,pelvis:[12,5,3],chest:[18,12,4],head:[0,6,-2],
      R:air(.338,.601,.43,{shape:"open"}),L:air(.621,-.573,-.02),
      footL:flying(.074,-.833,-.142,30),footR:flying(.146,-.744,.143,22),ball:loose([-.457,1.798,-.128],227)});
    page.key(22,{ball:loose([-.552,.23,-.017],322)});
    page.key(23,{
      hips:[0,.944,0],lift:0,pelvis:[7,12,2],chest:[16,16,6],head:[0,2,3],
      R:air(.713,.243,.245,{shape:"open"}),L:air(.703,-.091,.378,{shape:"open"}),
      footL:plant(.342,.081,26,18),footR:plant(.287,.033,11,13),
    });
    page.key(25,{
      hips:[0,.586,-.124],pelvis:[12,25,4],chest:[8,32,5],head:[0,11,2],
      R:air(.669,-.343,.238,{shape:"open"}),L:air(.639,-.398,.352,{shape:"open"}),
      footL:plant(.342,.081,26),footR:plant(.287,.033,11),ball:loose([-.72,.882,.103],379),
    });
    page.key(28,{
      hips:[.044,.93,-.016],chest:[-4,8,-3],head:[0,-4,1],R:air(.31,-.836,.071,{shape:"fist"}),
      L:air(.226,-.888,.19,{shape:"fist"}),ball:loose([-.979,1.053,.26],448),
    });
  },
});
export const stripSteps=[0,3,5,7,8,9,10,11,12,13,14,15,16,19,23,25];
