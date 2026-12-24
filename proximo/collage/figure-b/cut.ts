import type { Point, CutShape } from "../contract/paper";
import type { Loft } from "./loft";

export interface Box { left: number; bottom: number; width: number; height: number }
export function boxFor(mesh: Loft, margin: number): Box {
  return { left: mesh.loX-margin, bottom: mesh.loY-margin, width: mesh.hiX-mesh.loX+2*margin, height: mesh.hiY-mesh.loY+2*margin };
}

/** Simplify a chain of cell corners into long straight cuts. */
function snip(path: number[], lo: number, hi: number, result: Point[], w: number, h: number): void {
  const x = path[lo]! % w, y = Math.floor(path[lo]! / w);
  const dx = path[hi]! % w-x, dy = Math.floor(path[hi]! / w)-y;
  let worst = 1.24, split = -1;
  const norm = 1/(dx*dx+dy*dy || 1);
  for (let i = lo+1; i < hi; ++i) {
    const a = path[i]!%w-x, b = Math.floor(path[i]!/w)-y;
    const t = Math.max(0,Math.min(1,(dx*a+dy*b)*norm));
    const d = (a-t*dx)**2+(b-t*dy)**2;
    if (d>worst) { worst = d; split = i; }
  }
  if (split<0) result.push([x/w,y/h]);
  else {
    snip(path,lo,split,result,w,h);
    snip(path,split,hi,result,w,h);
  }
}

export class Scissors {
  private readonly mask = new Uint8Array(256*256);
  private readonly path: number[] = [];
  cut(mesh: Loft, box: Box, border: number): CutShape {
    const { left, bottom, width, height } = box;
    const w = Math.min(255, Math.ceil(width*3/border)), h = Math.min(255, Math.ceil(height*3/border));
    const sx = w/width, sy = h/height;
    const { mask, path } = this;
    mask.fill(0,0,w*h);
    const data = mesh.data;
    for (let j=0; j<mesh.count*9; j+=9) {
      const x = Math.floor((data[j]!-left)*sx);
      const y = Math.floor(h-(data[j+1]!-bottom)*sy);
      mask[x+y*w] = 1;
    }
    for (let k=w*4; k<w*(h-4); k++) {
      if(mask[k]!==1) continue;
      for(let b=-3; b<=3; b++) {
        const span = Math.abs(b)===3 ? 1 : Math.abs(b)===2 ? 2 : 3;
        for(let i=k+b*w-span; i<=k+b*w+span; i++) if(!mask[i]) mask[i]=2;
      }
    }
    const start = mask.findIndex(value => value!==0);
    const advance=[1,w,-1,-w], right=[0,-1,-w-1,-w], leftCell=[-w,0,-1,-w-1];
    let point=start, direction=0;
    path.length=0;
    do {
      path.push(point);
      point+=advance[direction]!;
      if(mask[point+leftCell[direction]!]) direction=(direction+3)%4;
      else if(!mask[point+right[direction]!]) direction=(direction+1)%4;
    } while(point!==start && path.length<w*h);
    path.push(start);
    const outline: Point[]=[];
    snip(path,0,path.length-1,outline,w,h);
    return {aspect:width/height,outline};
  }
}
