import { createFigureFactory } from "@/collage/figure-b";
import { createMoves } from "@/collage/moves";
import type { Cut, Look, MoveName, Rig } from "@/collage/contract/figure";
import { Proof, extent } from "./proof";
import { viewpoint } from "./angle";
import { model } from "./models";
import { checks } from "./checks";
import { benchmark } from "./bench";

const sizes:Record<string,readonly [number,number]>={
  "lineup-news":[2800,1300],"lineup-colour":[2800,1300],poses:[2800,1800],periods:[2800,1000],
  views:[2100,1350],dunks:[2100,1350],film:[2100,1350],strip:[3200,700],phone:[1170,2532],close:[1600,1600],cost:[32,32],
};
const poses:readonly [number,MoveName,number][]=[
  [7,"dribble",3],[3,"jumper",9],[1,"layup",10],[2,"dunk",17],
  [4,"slam",10],[8,"block",8],[9,"stance",2],[5,"shrug",6],
];
const cuts:Cut[]=["belted","short","loose","baggy","slim"];
const moves=createMoves();
const dunkFrames=[0,3,5,7,9,11,12,14,17,19,20,23,25,28,30,35];
const columns=[171,499,843,1231,1661,2127,2562];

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
  if(name==="checks"){
    canvas.dataset.checks=JSON.stringify(await checks(proof.renderer,factory));
  }else if(name==="cost"){
    const {look,paint}=model(2);
    const source=Array.from({length:36},(_,i)=>poseFor(look,"dunk",i));
    const results=benchmark(proof.renderer,factory,look,paint,source);
    canvas.dataset.cost=JSON.stringify(results);
  }else{
    const film=name==="film"||name==="dunks"||name==="views";
    const total=film?12:lineup?7:name==="periods"?5:name==="poses"||name==="phone"?8:name==="strip"?16:1;
    const seen:string[]=[];
    for(let i=0;i<total;i++){
      const [player,action,step]=poses[i%8]!;
      const {look,paint}=model(film?(name==="film"?4:2):lineup?i:total===8?player:2);
      const head=await proof.heads.take(look.id);
      paint.skin=head.skin;
      if(head.photo) seen.push(look.id);
      const photo=name==="lineup-news"||name==="periods"||name==="first"?null:head;
      if(name==="periods"){
        look.cut=cuts[i]!;
        look.gear=i===1?["longSocks"]:i===4?["legSleeves"]:[];
      }
      const strip=name==="strip";
      const raw=name==="views"?poseFor(look,"dunk",17):film?(name==="dunks"?poseFor(look,"dunk",10+i):poseFor(look,"slam",7+i)):total===8?poseFor(look,action,step):strip?poseFor(look,"dunk",dunkFrames[i]!)
        :total===1?poseFor(look,"stance",4):poseFor(look,"stand",i%2===0?0:26);
      const angle=lineup?[18,-22,14,-13,21,-17,-19][i]!:name==="views"?-66+i*12:
        total===8?[17,-28,-24,-47,-23,21,-17,15][i]!:name==="periods"?-16:strip?-31:total===1?-18:0;
      const pose=viewpoint(raw,angle);
      const figure=factory.figure(look,pose.bones,paint,strip||name==="phone"?"court":"hero");
      const pic=figure.print(pose);
      const {x0,x1,y0,y1}=extent(pic,pose,photo);
      const phone=name==="phone";
      const cols=film?6:phone?2:name==="poses"?4:name==="periods"?5:strip?16:1;
      const rows=film?2:phone?4:name==="poses"?2:1;
      const w=canvas.width/cols, h=canvas.height/rows;
      const fit=Math.min((w-16)/(x1-x0),(h-30)/(y1-y0));
      const scale=lineup?304:name==="periods"?451:phone?Math.min(fit,(290+29*i)/(y1-y0)):strip?Math.min(104,fit):fit;
      let x=(i%cols+.5)*w-(x0+x1)*scale/2;
      let y=(Math.floor(i/cols)+.5)*h+(y0+y1)*scale/2;
      if(lineup){x=columns[i]!;y=news?1031:1138;}
      if(name==="periods") y=898;
      if(strip) y=563-scale*moves.move("dunk",{seed:.43}).travel(dunkFrames[i]!,pose.bones)[1];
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
