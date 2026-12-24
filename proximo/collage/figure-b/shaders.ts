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
const vec3 bone=vec3(.98,.932,.824);
const vec3 black=vec3(.08,.058,.05);
void main(){
  float a=C.x, t=C.y, side=abs(a);
  int part=int(C.z+.5);
  vec3 colour=skin;
  float area=0., line=0.;
  if(part==1){
    float collar=length(vec2(a,t*2.3));
    float arm=1.0-abs(side-1.57)+min(t,.4)*1.72;
    float edge=min(collar-.47,arm-.52);
    if(edge>0.){
      area=.2;
      colour=edge<.045 ? piping : edge<.116 ? trim : jersey;
      if(abs(side-1.57)<.25 && t>.35) colour=trim;
      line=1.-smoothstep(.009,.024,edge);
    }
  }
  if(part==2){
    area=.4;
    colour=t>.72 ? piping : t>.68 ? trim : jersey;
    if(abs(side-1.57)<.2) colour=trim;
  }
  if(part==9){ area=.4; colour=t<.25 ? trim : jersey; }
  if(part==7){ area=.6; colour=t<.68?trim:bone; }
  if(part==8){ area=.8; colour=cos(a)<-.47 ? bone : jersey; }
  vec3 n=normalize(N);
  if(n.z<0.) n=-n;
  float l=dot(n,normalize(vec3(-.66,.82,.57)));
  float shade=1.-smoothstep(-.5,.95,l);
  shade=mix(shade, smoothstep(.38,.62,shade),.36);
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
