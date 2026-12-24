import { OrthographicCamera, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer, type Texture } from "three";
import { createHeadBook, type Head } from "@/collage/cast/heads";
import type { FigurePicture, Rig } from "@/collage/contract/figure";
import { createPaperKit } from "@/collage/paper";
import { Contact } from "./contact";
import { basketball } from "./ball";

export interface Extent {x0:number;x1:number;y0:number;y1:number}
export function extent(pic:FigurePicture,rig:Rig,head:Head|null):Extent {
  const left=-pic.width*pic.origin[0], bottom=pic.height*(pic.origin[1]-1);
  const [x,y]=rig.at.head;
  const {ball}=rig;
  const w=head?head.height*head.shape.aspect*.53:0;
  return {
    x0:Math.min(left,x-w,ball?ball.at[0]-.25:Infinity),
    x1:Math.max(left+pic.width,x+w,ball?ball.at[0]+.25:-Infinity),
    y0:Math.min(bottom,ball?ball.at[1]-.25:Infinity),
    y1:Math.max(bottom+pic.height,y+(head?head.height*head.pin[1]-Math.min(head.reach,rig.bones.neck*.37):0),ball?ball.at[1]+.25:-Infinity),
  };
}

export class Proof {
  readonly renderer = new WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  private readonly camera=new OrthographicCamera(-1,1,1,-1,.01,20);
  private readonly scene=new Scene();
  private readonly paper=createPaperKit({renderer:this.renderer,scene:this.scene,quality:"high",calm:true,random:()=>.41});
  private readonly cache=new Map<string,Texture>();
  private readonly loader=new TextureLoader();
  private readonly ball=basketball();
  private readonly contact=new Contact();
  readonly heads=createHeadBook({progress:1,
    async json<T>(path:string):Promise<T|null>{
      const response=await fetch("/collage/"+path);
      return response.ok?await response.json():null;
    },
    texture:async(path):Promise<Texture|null>=>{
      const found=this.cache.get(path);
      if(found) return found;
      const photo=await this.loader.loadAsync("/collage/"+path).catch(()=>null);
      if(photo){
        photo.colorSpace=SRGBColorSpace;
        this.cache.set(path,photo);
      }
      return photo;
    },
    release:(path):void=>{this.cache.get(path)?.dispose();this.cache.delete(path);},
  });

  draw(ctx:CanvasRenderingContext2D,pic:FigurePicture,rig:Rig,head:Head|null,x:number,y:number,scale:number,news:boolean):void {
    const {x0,x1,y0,y1}=extent(pic,rig,head);
    const w=Math.ceil((x1-x0)*scale),h=Math.ceil((y1-y0)*scale);
    const camera=this.camera;
    camera.position.z=4;
    camera.left=x0;camera.right=x1;camera.bottom=y0;camera.top=y1;
    camera.updateProjectionMatrix();
    this.renderer.setSize(w,h,false);
    this.renderer.setClearColor(0,0);
    const dots=Math.max(3.12/scale,.01053);
    const base={dots,castShadow:false,receiveShadow:false,thickness:0,crease:.24};
    const piece=this.paper.piece({...base,shape:pic.shape,height:pic.height,origin:pic.origin,
      print:{flats:pic.flats,plate:pic.ink,news:Number(news),slip:.109}});
    this.scene.add(piece.object);
    const face=head?this.paper.piece({...base,shape:head.shape,height:head.height,origin:head.pin,
      print:{photo:head.photo,ink:head.ink,news:Number(news),slip:0}}):null;
    if(face&&head){
      const {neck}=pic.anchors;
      const overlap=Math.min(head.reach,rig.bones.neck*.37);
      face.object.position.set((neck.at[0]-pic.origin[0])*pic.width-Math.sin(neck.angle)*overlap,
        (pic.origin[1]-neck.at[1])*pic.height-Math.cos(neck.angle)*overlap,.04);
      face.object.rotation.z=head.tilt-neck.angle;
      this.scene.add(face.object);
    }
    const ball=rig.ball?this.paper.piece({...base,shape:this.ball.shape,height:.505,origin:[.5,.5],
      print:{flats:this.ball.flats,plate:this.ball.ink,slip:.067}}):null;
    if(ball&&rig.ball){
      const {at,turn,held}=rig.ball;
      const behind=held==="both"?at[2]<rig.at.chest[2]:held&&at[2]<rig.at[`wrist${held}`][2]-.08;
      ball.object.position.set(at[0],at[1],behind?-.033:held?.029:at[2]<rig.at.chest[2]?-.026:.079);
      ball.object.rotation.z=turn[0]*.74+.19;
      if(held&&!behind){
        this.contact.set(rig);
        this.scene.add(this.contact.mesh);
        ball.object.traverse(part=>{part.renderOrder=3;});
      }
      this.scene.add(ball.object);
    }
    this.renderer.render(this.scene,this.camera);
    ctx.drawImage(this.renderer.domElement,x+x0*scale,y-y1*scale,w,h);
    this.contact.mesh.removeFromParent();
    piece.dispose();
    face?.dispose();
    ball?.dispose();
  }

  dispose():void {
    this.contact.dispose();
    this.heads.dispose();
    for(const texture of this.cache.values()) texture.dispose();
    this.ball.flats.dispose();
    this.ball.ink.dispose();
    this.paper.dispose();
    this.renderer.dispose();
  }
}
