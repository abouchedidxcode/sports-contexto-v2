"use client";
import { useEffect, useRef, type ReactElement } from "react";
import { createFigureFactory } from "@/collage/figure-b";
import { look, rig, paint } from "./first";
import { Proof } from "./proof";

export default function FigureLab(): ReactElement | null {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(():void=>{
    const canvas=ref.current;
    if(!canvas) return;
    const proof=new Proof();
    const factory=createFigureFactory({renderer:proof.renderer,quality:"high",random:()=>.5});
    const figure=factory.figure(look,rig.bones,paint,"hero");
    const ctx=canvas.getContext("2d")!;
    ctx.fillStyle="#1b1917";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    const pic=figure.print(rig);
    proof.draw(ctx,pic,800,1430,Math.min(1480/pic.width,1350/pic.height),true);
    canvas.dataset.ready="yes";
    factory.dispose();
    proof.dispose();
  },[]);
  return process.env.NODE_ENV==="production"?null:<canvas width={1600} height={1600} ref={ref} style={{width:"min(100vw,100vh)"}}/>;
}
