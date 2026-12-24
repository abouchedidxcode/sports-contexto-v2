import { CanvasTexture } from "three";

/** Three appliqué letters, one small mask shared by every colourway of the same team. */
export function lettering(code:string|null):CanvasTexture {
  const tile=document.createElement("canvas");
  tile.width=256;
  tile.height=112;
  if(code){
    const pen=tile.getContext("2d")!;
    pen.textAlign="center";
    pen.textBaseline="alphabetic";
    pen.lineJoin="round";
    pen.font="1000 110px Arial Black, Impact, system-ui, sans-serif";
    const word=code.slice(0,3).toUpperCase();
    const width=pen.measureText(word).width;
    pen.translate(128,93);
    pen.scale(224/width,1);
    pen.lineWidth=15;
    pen.strokeStyle="#000";
    pen.strokeText(word,0,0);
    pen.lineWidth=9;
    pen.strokeStyle="#777";
    pen.strokeText(word,0,0);
    pen.fillStyle="#fff";
    pen.fillText(word,0,0);
  }
  return new CanvasTexture(tile);
}
