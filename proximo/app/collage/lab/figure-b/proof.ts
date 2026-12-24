import { Camera, GLSL3, Mesh, PlaneGeometry, RawShaderMaterial, WebGLRenderer } from "three";
import type { FigurePicture } from "@/collage/contract/figure";
import { quadVertex } from "@/collage/figure-b/shaders";

const screen = `
precision highp float;
in vec2 st;
uniform sampler2D plates, paint;
uniform float pitch, news;
out vec4 colour;
float randomAt(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
void main(){
  vec4 line=texture(plates,st);
  vec4 dye=texture(paint,st);
  vec3 ink=vec3(.074,.061,.058);
  vec3 stock=vec3(.973,.916,.808);
  vec2 pixel=gl_FragCoord.xy;
  float grit=randomAt(pixel);
  vec2 screen=mat2(.85,.527,-.527,.85)*pixel/pitch;
  float grid=.5+.25*(cos(6.283*screen.x)+cos(6.283*screen.y));
  float density=clamp(line.g*.98+.105*(grit-.5),0.,1.);
  float dots=smoothstep(grid-.06,grid+.06,density);
  vec3 base=mix(dye.rgb,stock,news*dye.a);
  vec3 shaded=mix(base,ink,mix(dots,density,.12));
  colour=vec4(mix(shaded,ink,line.r)+(grit-.5)*.095,line.a);
}`;

export class Proof {
  readonly renderer = new WebGLRenderer({alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
  private readonly camera=new Camera();
  private readonly mesh=new Mesh(new PlaneGeometry(2,2),new RawShaderMaterial({
    vertexShader:quadVertex,fragmentShader:screen,glslVersion:GLSL3,
    uniforms:{plates:{value:null},paint:{value:null},pitch:{value:0},news:{value:0}},
  }));

  draw(ctx:CanvasRenderingContext2D,pic:FigurePicture,x:number,y:number,scale:number,news:boolean):void {
    const w=pic.width*scale,h=pic.height*scale;
    const u=this.mesh.material.uniforms;
    u.plates!.value=pic.ink;
    u.paint!.value=pic.flats;
    u.pitch!.value=Math.max(3.3,scale*.014);
    u.news!.value=Number(news);
    this.renderer.setSize(Math.ceil(w),Math.ceil(h),false);
    this.mesh.frustumCulled=false;
    this.renderer.render(this.mesh,this.camera);
    const left=x-w*pic.origin[0],top=y-h*pic.origin[1];
    ctx.fillStyle="#f6ead1";
    ctx.beginPath();
    for(const [s,t] of pic.shape.outline) ctx.lineTo(left+s*w,top+t*h);
    ctx.closePath();
    ctx.fill();
    ctx.drawImage(this.renderer.domElement,left,top,w,h);
  }

  dispose():void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.renderer.dispose();
  }
}
