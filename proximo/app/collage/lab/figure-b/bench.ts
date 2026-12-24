import { WebGLRenderTarget, type WebGLRenderer } from "three";
import type { FigureFactory, Look, Paint, Rig } from "@/collage/contract/figure";

interface Timing {
  medianMs:number;
  p95Ms:number;
  worstMs:number;
  includingReadbackMedianMs:number;
  includingReadbackWorstMs:number;
  triangles:number;
  drawCalls:number;
  width:number;
  height:number;
  platesBytes:number;
  sharedTextureBytes:number;
}
export function benchmark(renderer:WebGLRenderer,factory:FigureFactory,look:Look,paint:Paint,poses:Rig[]):Record<string,Timing> {
  const timings:Record<string,Timing>={};

  renderer.info.autoReset=false;
  const pixel=new Uint8Array(4);

  for(const detail of ["hero","court","small"] as const){
    const posesMs:number[]=[], completed:number[]=[];
    const figure=factory.figure(look,poses[0]!.bones,paint,detail);
    const picture=figure.print(poses[0]!);
    const {width,height}=picture.ink.image as {width:number;height:number};
    const target=picture.ink.renderTarget;
    if(!(target instanceof WebGLRenderTarget))throw new Error("No ink render target");
    const drain=():void=>renderer.readRenderTargetPixels(target,0,0,1,1,pixel,0,1);
    drain();
    for(let i=0;i<240;i++){
      const rig=poses[i%poses.length]!;
      renderer.info.reset();
      const begin=performance.now();
      figure.print(rig);
      const duration=performance.now()-begin;
      drain();
      if(i>=40){ posesMs.push(duration); completed.push(performance.now()-begin); }
    }
    completed.sort((a,b)=>a-b);
    posesMs.sort((a,b)=>a-b);
    const {triangles,calls}=renderer.info.render;
    timings[detail]={
      medianMs:+((posesMs[99]!+posesMs[100]!)*.5).toFixed(3),p95Ms:+posesMs[189]!.toFixed(3),worstMs:+posesMs[199]!.toFixed(3),
      includingReadbackMedianMs:+((completed[99]!+completed[100]!)*.5).toFixed(3),
      includingReadbackWorstMs:+completed[199]!.toFixed(3),
      triangles,drawCalls:calls,width,height,
      platesBytes:Math.ceil(width*height*8*4/3),sharedTextureBytes:width*height*12,
    };
    figure.dispose();
  }
  renderer.info.autoReset=true;
  return timings;
}
