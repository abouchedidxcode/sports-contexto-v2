import { Camera, Color, GLSL3, LinearMipmapLinearFilter, Mesh, NoBlending, PlaneGeometry, RawShaderMaterial, Vector4,
  WebGLRenderTarget, type Texture, type WebGLRenderer } from "three";
import type { Point } from "../contract/paper";
import { quadVertex } from "./shaders";

// Separate the supplied photograph into the same pigments as the figure.
// Keep the complete photograph at its native dimensions. Its eyes, hair
// and expression come directly from the source pixels.
const processFilm=`
precision highp float;
uniform sampler2D image;
uniform vec4 throat;
uniform vec3 skin;
uniform float news;
in vec2 st;
layout(location=0) out vec4 flats;
layout(location=1) out vec4 ink;
vec3 colour(vec3 p){
  return mix(12.92*p,1.055*pow(p,vec3(.416667))-.055,step(vec3(.0031308),p));
}
float light(vec3 p){ return dot(p,vec3(.25,.62,.13)); }
void main(){
  vec4 photo=texture(image,st);
  vec3 positive=colour(photo.rgb);
  float luma=light(positive);
  float mid=light(colour(textureLod(image,vec2(.5,.48),5.).rgb));
  float broad=light(colour(textureLod(image,st,2.18).rgb));
  // Local contrast compensates for the ink spread on the paper stock.
  float exposure=clamp((luma+.61*(luma-broad))*.5/clamp(mid,.18,.516),0.,1.);
  float relief=1.-smoothstep(.11,.93,exposure);
  vec3 grain=fract(gl_FragCoord.xyx*vec3(.1031,.103,.0973));
  grain+=dot(grain,grain.yzx+33.33);
  float speck=fract((grain.x+grain.y)*grain.z)-.5;
  float shade=.09+.521*relief+.131*speck;
  float black=(1.-smoothstep(.031,.179,exposure))*.847;
  vec3 pigment=positive*(1.+.878*shade)+.19*(luma-broad);
  pigment=mix(pigment,vec3(smoothstep(.133,.757,exposure)*.903+.097),news);
  // At the lower end of the throat transition into the same swatch used
  // under the jaw. This changes the ink density, never the face geometry.
  vec2 across=(st-throat.xy)/throat.zw;
  float join=(1.-smoothstep(.111,.59,across.y))*(1.-smoothstep(.39,.54,abs(across.x)));
  shade=mix(shade,.23+.216*across.x+.093*speck,join);
  pigment=mix(pigment,skin,join);
  flats=vec4(clamp(pigment,0.,1.),1.);
  ink=vec4(black*(1.-join)*photo.a,clamp(shade,0.,1.)*photo.a,0.,photo.a);
}`;

/** The lab holds only one photo negative between proofs. A live card can
 * hold this pair for the duration of a head, independent of the pose. */
export class PhotoPress {
  private readonly camera=new Camera();
  private readonly throat=new Vector4();
  private readonly skin=new Color();
  private readonly target=new WebGLRenderTarget(1,1,{count:2,depthBuffer:false,generateMipmaps:true,minFilter:LinearMipmapLinearFilter});
  private readonly process=new Mesh(new PlaneGeometry(2,2),new RawShaderMaterial({
    glslVersion:GLSL3,blending:NoBlending,depthWrite:false,depthTest:false,
    vertexShader:quadVertex,fragmentShader:processFilm,
    uniforms:{image:{value:null},throat:{value:this.throat},skin:{value:this.skin},news:{value:0}},
  }));

  expose(renderer:WebGLRenderer,image:Texture,pin:Point,neck:number,height:number,skin:string|null,news:boolean):{flats:Texture;plate:Texture}{
    const {width:w,height:h}=image.image as {width:number;height:number};
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
    this.target.setSize(w,h);
    this.process.frustumCulled=false;
    this.process.material.uniforms.image!.value=image;
    this.process.material.uniforms.news!.value=Number(news);
    this.throat.set(pin[0],1-pin[1],neck*h/(height*w),neck*.5/height);
    this.skin.set(skin??"#f4e9d0").convertLinearToSRGB();
    try{
      renderer.setRenderTarget(this.target);
      renderer.render(this.process,this.camera);
    }finally{
      renderer.setRenderTarget(previous,face,level);
    }
    return {flats:this.target.textures[0]!,plate:this.target.textures[1]!};
  }

  dispose():void{
    this.target.dispose();
    this.process.geometry.dispose();
    this.process.material.dispose();
  }
}
