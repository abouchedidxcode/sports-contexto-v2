import { CanvasTexture } from "three";
import type { Paint } from "../contract/figure";

// Compass cuts on a 60 by 80 pattern. Counters are knocked out of the
// same patch as the letter. These are original letters for the magazine.
const patches:Record<string,string>={
  A:"M0 80L17 0H43L60 80H41L38 62H21L18 80ZM24 48H36L30 15Z",
  B:"M1 0H48L59 11V31L51 39L59 46V69L48 80H1ZM20 15V32H37L40 29V18L37 15ZM20 47V65H37L40 62V50L37 47Z",
  C:"M58 29H39V18L36 15H23L20 18V62L23 65H36L39 62V51H58V69L47 80H12L1 69V11L12 0H47L58 11Z",
  E:"M1 0H59V16H21V32H50V47H21V64H59V80H1Z",
  F:"M2 0H59V16H22V34H51V49H22V80H2Z",
  H:"M1 0H21V31H39V0H59V80H39V48H21V80H1Z",
  I:"M4 0H56V15H40V65H56V80H4V65H20V15H4Z",
  L:"M2 0H23V63H59V80H2Z",
  M:"M0 0H21L30 30L39 0H60V80H44V31L34 61H26L16 31V80H0Z",
  O:"M12 0H48L59 11V69L48 80H12L1 69V11ZM20 18V62L23 65H37L40 62V18L37 15H23Z",
  R:"M1 0H48L59 11V38L48 49L60 80H39L29 51H20V80H1ZM20 15V35H37L40 32V18L37 15Z",
  U:"M1 0H21V61L24 64H36L39 61V0H59V68L47 80H13L1 68Z",
};
const bone="#fff4db",black="#1b1512";
type Pattern = readonly [fill:string,edge:string,cast:string,slant:number,arch:number,tall:number,width:number];
function pattern({code,trim,piping,jersey}:Paint):Pattern{
  switch(code){
    case "LAL": return [trim,piping,black,.242,4,.97,1.02];
    case "BUF": return [piping,trim,trim,0,16,.85,1.07];
    case "CHI": return [trim,piping,black,0,13,.932,1.034];
    case "MEM": return [piping,trim,black,0,-2,.886,1.076];
    case "ORL": return [bone,trim,piping,.304,8,.966,.98];
    case "HOU": return jersey==="#f7f3ea"?[trim,bone,piping,.13,0,1.13,.899]:[trim,piping,piping,.086,0,1.09,.931];
    default:return [bone,trim,black,.074,6,.94,1];
  }
}

function varsity(pen:CanvasRenderingContext2D,word:string,design:Pattern):void{
  const [fill,edge,cast,slant,arch,tall,width]=design;
  const letters=Array.from(word,char=>new Path2D(patches[char]));
  pen.lineJoin="round";
  for(const [colour,stroke,dx,dy] of [[cast,11,2,4],[edge,8,0,0],[fill,0,0,0]] as const){
    letters.forEach((letter,i)=>{
      const side=i-1;
      pen.save();
      pen.translate(128+side*71*width+dx,54+arch*(side*side-.5)+dy);
      pen.transform(width,.013*arch*side,-slant,tall,0,0);
      pen.translate(-30,-40);
      if(stroke){
        pen.lineWidth=stroke;
        pen.strokeStyle=colour;
        pen.stroke(letter);
      }else{
        pen.fillStyle=colour;
        pen.fill(letter,"evenodd");
      }
      pen.restore();
    });
  }
}

/** A small, transparent appliqué in the uniform's own spot colours. */
export function lettering(paint:Paint):CanvasTexture{
  const tile=document.createElement("canvas");
  tile.width=256;
  tile.height=112;
  if(!paint.code) return new CanvasTexture(tile);
  const pen=tile.getContext("2d")!;
  const word=paint.code.slice(0,3).toUpperCase();
  const design=pattern(paint);
  if([...word].every(char=>patches[char])){
    varsity(pen,word,design);
  }else{
    const [fill,edge,cast]=design;
    pen.textAlign="center";
    pen.textBaseline="alphabetic";
    pen.lineJoin="round";
    pen.font="1000 110px Arial Black, Impact, system-ui, sans-serif";
    pen.translate(128,93);
    pen.scale(224/pen.measureText(word).width,1);
    pen.lineWidth=14;
    pen.strokeStyle=cast;
    pen.strokeText(word,2,3);
    pen.lineWidth=9;
    pen.strokeStyle=edge;
    pen.strokeText(word,0,0);
    pen.fillStyle=fill;
    pen.fillText(word,0,0);
  }
  // Leave an unprinted perimeter for the clamp samples beyond the mask.
  pen.setTransform(1,0,0,1,0,0);
  pen.clearRect(0,0,256,2);pen.clearRect(0,110,256,2);
  pen.clearRect(0,0,2,112);pen.clearRect(254,0,2,112);
  return new CanvasTexture(tile);
}
