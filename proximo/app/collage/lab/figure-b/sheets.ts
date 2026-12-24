import { createFigureFactory } from "@/collage/figure-b";
import { createMoves } from "@/collage/moves";
import type { Cut, Look, MoveName, Rig } from "@/collage/contract/figure";
import { Proof, extent } from "./proof";
import { model } from "./models";
import { benchmark } from "./bench";

const sizes:Record<string,readonly [number,number]>={
  "lineup-news":[2800,1300],"lineup-colour":[2800,1300],poses:[2800,1800],periods:[2800,1000],
  strip:[3200,700],phone:[1170,2532],close:[1600,1600],cost:[32,32],
};
const poses:readonly [number,MoveName,number][]=[
  [7,"dribble",3],[3,"jumper",9],[1,"layup",10],[2,"dunk",17],
  [4,"slam",13],[6,"block",8],[0,"stance",2],[5,"shrug",6],
];
const cuts:Cut[]=["belted","short","loose","baggy","slim"];
const moves=createMoves();
const columns=[163,474,834,1218,1656,2121,2574];

function poseFor(look:Look,name:MoveName,step:number):Rig{
  const bones=moves.bonesFor(look);
  const move=moves.move(name,{hand:look.hand,seed:.43});
  return move.pose(step,bones);
}

export async function sheet(canvas:HTMLCanvasElement,name:string):Promise<void> {
  const proof=new Proof();
  const factory=createFigureFactory({renderer:proof.renderer,quality:"high",random:()=>.5});
  const ctx=canvas.getContext("2d")!;
  const lineup=name.startsWith("lineup");
  [canvas.width,canvas.height]=sizes[name]??[1600,1600];
  ctx.fillStyle="#1b1917";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  const news=name==="lineup-news"||name==="phone"||name==="close"||name==="first";
  await factory.ready;
  if(name==="cost"){
    const {look,paint}=model(2);
    const source=Array.from({length:36},(_,i)=>poseFor(look,"dunk",i));
    const results=benchmark(proof.renderer,factory,look,paint,source);
    canvas.dataset.cost=JSON.stringify(results);
  }else{
    const total=lineup?7:name==="periods"?5:name==="poses"||name==="phone"?8:name==="strip"?16:1;
    const seen:string[]=[];
    for(let i=0;i<total;i++){
      const [player,action,step]=poses[i%8]!;
      const {look,paint}=model(lineup?i:total===8?player:2);
      const head=await proof.heads.take(look.id);
      paint.skin=head.skin;
      if(head.photo) seen.push(look.id);
      const photo=name==="lineup-news"||name==="periods"||name==="first"?null:head;
      if(name==="periods"){
        look.cut=cuts[i]!;
        look.gear=i===1?["longSocks"]:i===4?["legSleeves"]:[];
      }
      const strip=name==="strip";
      const pose=total===8?poseFor(look,action,step):strip?poseFor(look,"dunk",i*2+1)
        :total===1?poseFor(look,"stance",4):poseFor(look,"stand",i%2===0?0:26);
      const figure=factory.figure(look,pose.bones,paint,strip||name==="phone"?"court":"hero");
      const pic=figure.print(pose);
      const {x0,x1,y0,y1}=extent(pic,pose,photo);
      const phone=name==="phone";
      const cols=phone?2:name==="poses"?4:name==="periods"?5:strip?16:1;
      const rows=phone?4:name==="poses"?2:1;
      const w=canvas.width/cols, h=canvas.height/rows;
      const fit=Math.min((w-16)/(x1-x0),(h-30)/(y1-y0));
      const scale=lineup?322:name==="periods"?451:phone?Math.min(fit,(290+29*i)/(y1-y0)):strip?Math.min(104,fit):fit;
      let x=(i%cols+.5)*w-(x0+x1)*scale/2;
      let y=(Math.floor(i/cols)+.5)*h+(y0+y1)*scale/2;
      if(lineup){x=columns[i]!;y=news?998:1122;}
      if(name==="periods") y=898;
      if(strip) y=563-scale*moves.move("dunk",{seed:.43}).travel(i*2+1,pose.bones)[1];
      proof.draw(ctx,pic,pose,photo,x,y,scale,news);
      proof.heads.drop(look.id);
      figure.dispose();
    }
    canvas.dataset.photos=seen.join(",");
  }
  factory.dispose();
  proof.dispose();
  canvas.dataset.ready="yes";
}
