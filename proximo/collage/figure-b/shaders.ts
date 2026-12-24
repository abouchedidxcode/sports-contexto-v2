import { details } from "./ink";
const projection=`
uniform vec4 box;
const vec3 lamp=vec3(-.52,.72,.46);
vec3 projectLamp(vec3 p){
  vec3 delta=p-vec3(box.xy+.5*box.zw,0.);
  vec3 right=normalize(vec3(lamp.z,0.,-lamp.x));
  vec3 up=cross(lamp,right);
  return vec3(dot(delta,right),dot(delta,up),-dot(delta,lamp))*(1.53/max(box.z,box.w));
}`;
export const shadowVertex=`
precision highp float;
in vec3 position;
${projection}
void main(){ gl_Position=vec4(projectLamp(position),1.); }`;
export const shadowFragment=`
precision highp float;
out vec4 shadow;
void main(){ shadow=vec4(1.); }`;

export const vertex = `
precision highp float;
in vec3 position, normal, cloth;
uniform vec4 box;
out vec3 N, P, C;
void main(){
  gl_Position = vec4(2.0*(position.xy-box.xy)/box.zw-1., -position.z*.48, 1.);
  N=normalize(normal);
  P=position;
  C=cloth;
}`;

export const lighting = `
precision highp float;
in vec3 N, P, C;
layout(location=0) out vec4 flats;
layout(location=1) out vec4 photo;
uniform vec3 skin, jersey, trim, piping;
uniform float tension;
uniform sampler2D typeMask, shadowMap;
${projection}
${details}
float shadowAt(vec3 p,float light){
  vec3 uv=projectLamp(p)*.5+.5;
  vec2 texel=1./vec2(textureSize(shadowMap,0));
  float bias=.0022+.002*(1.-light);
  float dark=0.;
  for(int j=0;j<4;j++){
    vec2 stepDir=vec2(j%2,j/2)-.5;
    float depth=texture(shadowMap,uv.xy+texel*stepDir).r;
    dark+=smoothstep(bias,bias+.006,uv.z-depth)*.25;
  }
  return dark;
}
const vec3 bone=vec3(.98,.932,.824);
const vec3 black=vec3(.08,.058,.05);
void main(){
  float a=C.x, t=C.y, side=abs(a);
  int part=int(C.z+.5);
  vec3 colour=skin;
  float area=0., line=0., applique=0.;
  if(part==1&&t>=-.06){
    float collar=length(vec2(a,t*2.3));
    float arm=abs(side-1.57)+t*t*4.82+.077;
    float edge=min(collar-.47-.362*max(0.,.122-t)*5.,arm-.52);
    if(edge>0.){
      area=.2;
      colour=edge<.045 ? piping : edge<.116 ? trim : jersey;
      if(abs(side-1.57)<.25 && t>.35) colour=trim;
      line=1.-smoothstep(.009,.024,edge);
      vec2 uv=vec2(.5+.692*a,.5-(t-.416-.125*a*a)*4.68);
      vec4 word=texture(typeMask,uv);
      vec3 emblem=mix(black,trim,min(1.,word.r*2.15));
      emblem=mix(emblem,bone,smoothstep(.48,.94,word.r));
      colour=mix(colour,emblem,word.a);
      applique=word.a;
    }
  }
  if(part==2){
    area=.4;
    colour=t>1. ? black : t>.944 ? piping : t>.90 ? trim : jersey;
    if(abs(side-1.57)<.29 && t<.95) colour=abs(side-1.57)<.19?trim:piping;
    line=1.-smoothstep(.002,.012,abs(t-.9));
  }
  if(part==9){ area=.4; colour=t<.12||t>.89?black:trim; }
  if(part==7){ area=.6; colour=t<.68?trim:bone; }
  if(part==8){
    area=.8;
    float panel=.31+.23*smoothstep(.16,.82,side)+.24*smoothstep(1.31,2.,side);
    float seam=abs(t-panel-.14*cos(side*3.6));
    colour=t<.027?trim:t<.133?bone:t<panel+.14*cos(side*3.6)?jersey:bone;
    if(t>.13 && side>1.97 && t<.27+.56*smoothstep(2.1,2.8,side)) colour=trim;
    if(t>.13 && side<.58) colour=jersey;
    line=max(1.-smoothstep(.007,.025,seam),1.-smoothstep(.004,.014,abs(t-.131)));
  }
  if(part==12){ area=.8; colour=t>.84?jersey:trim; line=1.-smoothstep(.024,.04,abs(t-.84)); }
  if(part==13){ area=.8; colour=bone; }
  line=max(line,garmentInk(part,a,t,tension));
  line=max(line,contour(part,a,t));
  vec3 n=normalize(N);
  if(n.z<0.) n=-n;
  float l=dot(n,normalize(vec3(-.66,.82,.57)));
  float shade=1.-smoothstep(-.5,.94,l);
  shade=mix(shade, smoothstep(.38,.62,shade),.36);
  if(area==.2||area==.4) shade=pow(shade,2.04)*.688;
  if(area==.8||area==.6) shade*=.61;
  if(part==13) shade*=.14;
  float occluded=shadowAt(P,l);
  shade=mix(shade,max(shade,.787),occluded*(area==0.?.58:.32));
  shade*=1.-applique*.76;
  line=max(line,smoothstep(.79,.98,shade)*.79);
  flats=vec4(colour,float(area==0.));
  photo=vec4(line,shade,area,1.);
}`;

export const quadVertex = `
precision highp float;
in vec3 position;
out vec2 st;
void main(){ st=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;

export const develop = `
precision highp float;
in vec2 st;
layout(location=0) out vec4 flats;
layout(location=1) out vec4 ink;
uniform sampler2D dye, raw, depths;
uniform vec2 lineSize;
void main(){
  vec4 here=texture(raw,st);
  float d=texture(depths,st).r;
  float width=.58+here.g*.48;
  float line=here.r;
  float occ=0.;
  for(int i=0; i<8; i++){
    vec2 stepDir=vec2(cos(float(i)*.7854),sin(float(i)*.7854))*lineSize;
    float sampleDepth=texture(depths,st+stepDir*width).r;
    float diff=sampleDepth-d;
    if(here.a>.5) line=max(line,smoothstep(.004,.014,abs(diff)));
    else line=max(line,float(sampleDepth<.99));
    float over=d-texture(depths,st+stepDir*3.).r;
    occ+=smoothstep(.001,.012,over)*(1.-smoothstep(.03,.09,over));
  }
  flats=texture(dye,st);
  ink=vec4(line,min(1.,here.g+.067*occ),here.b,max(here.a,line));
}`;
