import { details } from "./ink";
const projection = `
uniform vec4 box;
const vec3 lamp=vec3(-.52,.72,.46);
vec3 projectLamp(vec3 p){
  vec3 delta=p-vec3(box.xy+.5*box.zw,0.);
  vec3 right=normalize(vec3(lamp.z,0.,-lamp.x));
  vec3 up=cross(lamp,right);
  return vec3(dot(delta,right),dot(delta,up),-dot(delta,lamp))*(1.53/max(box.z,box.w));
}`;
export const shadowVertex = `
precision highp float;
in vec3 position;
${projection}
void main(){ gl_Position=vec4(projectLamp(position),1.); }`;
export const shadowFragment = `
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
uniform bool pinstripe;
uniform vec2 drape;
uniform vec4 wear;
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
  int period=int(wear.x);
  bool vintage=period<2;
  if(part==1&&t>=0.){
    float collar=length(vec2(a,t*(vintage?2.72:2.3)));
    if(period==4) collar=.58*collar+.42*(side+2.42*t);
    float arm=abs(side-1.57)+t*t*3.51-.08;
    float edge=min(collar-(vintage?.406:.466)-.155*max(0.,.099-t)*7.,arm-(vintage?.664:.52));
    if(wear.w>.5 && side>.51){colour=bone;area=.2;}
    if(edge>0.){
      area=.2;
      colour=edge<.042 ? piping : edge<.121 ? trim : jersey;
      if(abs(side-1.57)<(vintage?.16:.37) && t>.414) colour=abs(side-1.57)<(vintage?.082:.233)?trim:piping;
      if(period==3&&pinstripe&&edge>.19){
        float pin=abs(fract(a*8.75)-.5);
        colour=mix(colour,piping,.43*(1.-smoothstep(.012,.019+.5*fwidth(a)*8.75,pin)));
      }
      line=1.-smoothstep(.009,.024,edge);
      vec2 uv=vec2(.5+.682*a,.5-(t-.403-.037*a*a)*4.215);
      vec4 word=texture(typeMask,uv);
      word.a*=float(all(lessThan(abs(uv-.5),vec2(.5))));
      colour=mix(colour,word.rgb,word.a);
      applique=word.a;
    }
  }
  if(part==2||part==3){
    area=.4;
    colour=t>1. ? black : t>.944 ? piping : t>.90 ? trim : jersey;
    if(abs(side-1.57)<.29 && t<.95) colour=abs(side-1.57)<.19?trim:piping;
    line=1.-smoothstep(.002,.012,abs(t-.9));
  }
  if(part==9){
    area=.4; colour=t<.12||t>.89?black:trim;
    if(period==0){
      colour=bone;
      if(t>.12&&t<.86)colour=black;
      if(abs(fract(a*1.37+.5)-.5)<.058)colour=jersey;
      if(side<.174&&t>.085&&t<.93) colour=side>.12||t<.232||t>.769?bone:trim;
      line=step(.166,side)*step(side,.19);
    }else if(vintage) colour=t<.19||t>.76?bone:jersey;
    else if(period==4) colour=t<.2?trim:jersey;
  }
  if(part==7){
    area=.6; colour=bone;
    if(period==1){
      if((t>.036&&t<.103)||(t>.179&&t<.224)) colour=jersey;
      if(t>.123&&t<.157)colour=trim;
    }else if(period==0){ if(t<.054||t>.114&&t<.164)colour=trim; }
    else if(period==4) colour=black;
    else if(t<.093)colour=trim;
    line=max(1.-smoothstep(.012,.038,t),.15*step(.89,cos(39.*a)));
  }
  if(part==16){ area=1.; colour=t<.13||t>.88?trim:bone; line=.22*step(.75,cos(74.*t)); }
  if(part==11&&t>.432&&t<1.925){
    area=.6; colour=t<.48||t>1.87?trim:bone;
    line=max(step(t,.453),step(1.903,t));
  }
  if((part==14||part==11)&&wear.w>.5&&t<.526){
    area=.2; colour=t>.475?trim:bone;
  }
  if(part==15){
    if(wear.y>.5&&t<1.84){ area=.6; colour=t>1.716?trim:vec3(.164,.149,.144); }
    if(wear.z>.5&&t>.79&&t<1.267){
      area=.6; colour=t<.858||t>1.186?trim:black;
      if(length(vec2(a,(t-1.)*5.))<.813) colour=vec3(.183,.163,.14);
    }
  }
  if(part==8){
    area=.8;
    float panel=.31+.23*smoothstep(.16,.82,side)+.24*smoothstep(1.31,2.,side);
    float seam=abs(t-panel-.14*cos(side*3.6));
    colour=t<.027?trim:t<.133?bone:t<panel+.14*cos(side*3.6)?jersey:bone;
    if(t>.13 && side>1.97 && t<.27+.56*smoothstep(2.1,2.8,side)) colour=trim;
    if(t>.13 && side<.58) colour=jersey;
    line=max(1.-smoothstep(.007,.025,seam),1.-smoothstep(.004,.014,abs(t-.131)));
    if(vintage){
      colour=period==0?bone:t>.13?jersey:bone;
      if(side<.763 && t>.13) colour=bone;
      if(t>.132&&t<.181) colour=trim;
      line=1.-smoothstep(.006,.024,abs(t-.126));
    }else if(period==4){
      colour=t<.127?bone:t<.199?trim:black;
      if(side<.865&&t>.189)colour=jersey;
    }
    if(t<0.){
      float grip=fract(side*4.71+abs(t+.693)*1.82);
      colour=side>2.38||side<.934||t<-.67?trim:black;
      line=max(1.-step(.237,grip),step(-.054,t));
    }
    if(!vintage&&t>.038&&t<.094&&side>2.034&&side<2.804) colour=trim;
    if(t>0.){
      float tread=fract(side*9.3);
      if(t<.04) line=max(line,.66*(1.-smoothstep(.051,.207,tread)));
      if(t>.126){
        // Stitched toe cap, reinforcing panel and a rolled collar.
        float toe=t-.481+.383*side*side;
        float counter=side-2.03-.71*smoothstep(.13,.711,t);
        float holes=length(fract(vec2(a*7.42,t*7.31))-.5);
        if(side<.58 && toe>.078 && t<.875) line=max(line,.62*(1.-smoothstep(.032,.236,holes)));
        line=max(line,pen(toe,side*1.25,.037));
        line=max(line,pen(counter,(t-.461)*2.848,.033));
        line=max(line,pen(t-.796-.1*sin(4.*side),(side-2.56)*1.16,.028));
        if(t>.725&&side>1.061&&side<2.011){
          float eye=length(vec2((fract((side-.972)*5.29)-.5)*.21,t-.810));
          if(eye<.047) colour=eye<.028?black:trim;
        }
        if(side>1.868&&counter<.0&&t<.519) colour=mix(colour,trim,.38);
      }else line=max(line,.672*pen(t-.087+.028*sin(4.*a),(side-1.471)*.796,.009));
    }
  }
  if(part==12){ area=.8; colour=t>.84?jersey:trim; line=1.-smoothstep(.024,.04,abs(t-.84)); }
  if(part==12&&vintage) colour=bone;
  if(part==13){ area=.8; colour=vintage?black:bone; line=smoothstep(1.07,1.46,side)*.842; }
  line=max(line,garmentInk(part,a,t,tension));
  line=max(line,contour(part,a,t));
  vec3 n=normalize(N);
  if(n.z<0.) n=-n;
  float l=dot(n,normalize(vec3(-.69,.77,.525)));
  // The photo projects a short shadow under the jaw. Its right edge
  // reaches down over the collar while the left clavicle catches the key.
  float jaw=0.;
  if(part==1){
    float ellipse=length(vec2((a-.132)*1.37,(t+.17-.193*a)*4.05));
    jaw=(1.-smoothstep(.564,1.16,ellipse))*.561;
  }
  float shade=1.-smoothstep(-.426,.96,l);
  shade=mix(shade, smoothstep(.38,.62,shade),.36);
  if(area==.2||area==.4) shade=pow(shade,1.48)*.812;
  if(area==.8||area==.6) shade*=.61;
  if(part==13) shade*=.14;
  float occluded=shadowAt(P,l);
  shade=mix(shade,max(shade,.787),occluded*(area==0.?.77:.52));
  shade=max(shade,jaw);
  // Bright planes of skin and small rims on the folded jersey catch a
  // second, lighter spot tint. No view-dependent or glossy component.
  float sun=smoothstep(.545,.895,l)*(1.-occluded)*(1.-jaw);
  if(area==0.){
    float relief=smoothstep(.069,.95,l)*(1.-occluded*.79)*(1.-jaw);
    colour=mix(colour,bone,relief*.171);
    shade*=.89;
    if(part==1){
      // Leave a small wash of the measured skin colour where the lower
      // edge of the photo crosses the throat. The jaw shadow falls below it.
      float throat=(1.-smoothstep(-.084,.083,t))*(1.-smoothstep(.65,1.38,side));
      shade=mix(shade,.27+.132*sin(a),throat);
      colour=mix(colour,skin,throat*.59);
    }
  }
  if(area==.2||area==.4) colour=mix(colour,bone,.157*sun*(1.-applique));
  shade*=1.-applique*.76;
  // Fine tooth on the middle values of the negative. The dots are entirely
  // downstream in the stock shader, and the garment plate stays discrete.
  vec3 grain=fract(gl_FragCoord.xyx*vec3(.1031,.103,.0973));
  grain+=dot(grain,grain.yzx+33.33);
  float speck=fract((grain.x+grain.y)*grain.z)-.5;
  shade=clamp(shade+.135*speck,0.,1.);
  line=max(line,smoothstep(.704,.965,shade)*.88);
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
  vec4 here=texelFetch(raw,ivec2(gl_FragCoord.xy),0);
  float d=texture(depths,st).r;
  // A brush leans into the form at a shadow and lifts on the lit rim.
  // The slow sweep changes pressure along an uninterrupted contour.
  vec2 travel=st/lineSize;
  float sweep=.753+.304*sin(dot(travel,vec2(.221,.147)))+.193*sin(dot(travel,vec2(-.091,.069)));
  float facing=here.a>.5?1.:-1.;
  float line=here.r;
  float occ=0.;
  for(int i=0; i<8; i++){
    vec2 ray=vec2(cos(float(i)*.7854),sin(float(i)*.7854));
    vec2 stepDir=ray*lineSize;
    float intoLight=facing*dot(ray,vec2(-.601,.799));
    float width=(1.-.644*intoLight)*sweep;
    vec2 nearTap=st+stepDir*width;
    float sampleDepth=texture(depths,nearTap).r;
    float diff=sampleDepth-d;
    float silhouette=abs(texture(raw,nearTap).a-here.a);
    // Separate the outside edge from lines at occlusions. A dab towards a
    // distant surface is strong, a dab back onto the near side is light.
    float overlap=smoothstep(.005,.019,abs(diff))*(.45+.55*step(0.,diff));
    float hard=step(.5,here.a)*step(sampleDepth,.99)*overlap;
    line=max(line,max(silhouette,hard)*smoothstep(.216,.563,width));
    float over=d-texture(depths,st+stepDir*3.).r;
    occ+=smoothstep(.001,.012,over)*(1.-smoothstep(.03,.09,over));
  }
  flats=texture(dye,st);
  ink=vec4(line,min(1.,here.g+.067*occ),here.b,max(here.a,line));
}`;
