import { OrthographicCamera, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer, type Texture } from "three";
import { createHeadBook, type Head } from "@/collage/cast/heads";
import type { FigurePicture, Rig, Vec3 } from "@/collage/contract/figure";
import { createPaperKit } from "@/collage/paper";
import { FIGURE_DOTS, PhotoPress } from "@/collage/figure-b/photo";
import { TUNING } from "@/collage/cast/tuning";
import { Contact } from "./contact";
import { basketball } from "./ball";

export interface Extent {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
export function extent(pic: FigurePicture, rig: Rig, head: Head | null): Extent {
  const left = -pic.width * pic.origin[0],
    bottom = pic.height * (pic.origin[1] - 1);
  const { ball } = rig;
  let x0 = left,
    x1 = left + pic.width,
    y0 = bottom,
    y1 = bottom + pic.height;
  if (head) {
    const [x, y] = rig.at.neck;
    const { angle } = pic.anchors.neck;
    const c = Math.cos(head.tilt - angle),
      s = Math.sin(head.tilt - angle);
    for (const [u, v] of head.shape.outline) {
      const dx = (u - head.pin[0]) * head.height * head.shape.aspect;
      const dy = (head.pin[1] - v) * head.height;
      const px = x + Math.sin(angle) * TUNING.throat + dx * c - dy * s;
      const py = y + Math.cos(angle) * TUNING.throat + dx * s + dy * c;
      x0 = Math.min(x0, px - 0.011);
      x1 = Math.max(x1, px + 0.011);
      y0 = Math.min(y0, py - 0.011);
      y1 = Math.max(y1, py + 0.011);
    }
  }
  if (ball) {
    x0 = Math.min(x0, ball.at[0] - 0.266);
    x1 = Math.max(x1, ball.at[0] + 0.266);
    y0 = Math.min(y0, ball.at[1] - 0.266);
    y1 = Math.max(y1, ball.at[1] + 0.266);
  }
  return { x0, x1, y0, y1 };
}

export class Proof {
  readonly renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  private readonly scene = new Scene();
  private readonly paper = createPaperKit({
    renderer: this.renderer,
    scene: this.scene,
    quality: "high",
    calm: true,
    random: () => 0.41,
  });
  private readonly cache = new Map<string, Texture>();
  private readonly loader = new TextureLoader();
  private readonly ball = basketball();
  private readonly contact = new Contact();
  private readonly film = new PhotoPress();
  readonly heads = createHeadBook({
    progress: 1,
    async json<T>(path: string): Promise<T | null> {
      const response = await fetch("/collage/" + path);
      return response.ok ? await response.json() : null;
    },
    texture: async (path): Promise<Texture | null> => {
      const found = this.cache.get(path);
      if (found) return found;
      const photo = await this.loader.loadAsync("/collage/" + path).catch(() => null);
      if (photo) {
        photo.colorSpace = SRGBColorSpace;
        this.cache.set(path, photo);
      }
      return photo;
    },
    release: (path): void => {
      this.cache.get(path)?.dispose();
      this.cache.delete(path);
    },
  });

  draw(
    ctx: CanvasRenderingContext2D,
    pic: FigurePicture,
    rig: Rig,
    head: Head | null,
    x: number,
    y: number,
    scale: number,
    news: boolean,
  ): void {
    const { x0, x1, y0, y1 } = extent(pic, rig, head);
    const w = Math.ceil((x1 - x0) * scale),
      h = Math.ceil((y1 - y0) * scale);
    const camera = this.camera;
    camera.position.z = 4;
    camera.left = x0;
    camera.right = x1;
    camera.bottom = y0;
    camera.top = y1;
    camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.renderer.setClearColor(0, 0);
    const dots = FIGURE_DOTS;
    const base = { dots, castShadow: false, receiveShadow: false, thickness: 0, crease: 0.24 };
    const piece = this.paper.piece({
      ...base,
      shape: pic.shape,
      height: pic.height,
      origin: pic.origin,
      print: { flats: pic.flats, plate: pic.ink, news: Number(news), slip: 0.109 },
    });
    this.scene.add(piece.object);
    const { angle } = pic.anchors.neck;
    const seatX = rig.at.neck[0] + Math.sin(angle) * TUNING.throat;
    const seatY = rig.at.neck[1] + Math.cos(angle) * TUNING.throat;
    const negative = head?.photo
      ? this.film.expose(
          this.renderer,
          head.photo,
          { x: seatX, y: seatY, angle: head.tilt - angle, pin: head.pin, neck: head.neck, height: head.height },
          pic,
          news,
        )
      : { ink: head?.ink ?? null };
    const face = head
      ? this.paper.piece({
          ...base,
          shape: head.shape,
          height: head.height,
          origin: head.pin,
          print: { ...negative, news: Number(news), slip: 0 },
        })
      : null;
    if (face && head) {
      face.object.position.set(seatX, seatY, 0.04);
      face.object.rotation.z = head.tilt - angle;
      this.scene.add(face.object);
    }
    const ball = rig.ball
      ? this.paper.piece({
          ...base,
          shape: this.ball.shape,
          height: 0.505,
          origin: [0.5, 0.5],
          print: { flats: this.ball.flats, plate: this.ball.ink, slip: 0.067 },
        })
      : null;
    if (ball && rig.ball) {
      const { at, turn, held } = rig.ball;
      const behind =
        held && at[2] < rig.at.chest[2] && Math.abs(at[0] - rig.at.chest[0]) < rig.bones.shoulders * 0.7 && at[1] < rig.at.head[1];
      const close = (p: Vec3): boolean => Math.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]) < 0.25 + rig.bones.hand;
      const touch = held || close(rig.at.wristL) || close(rig.at.wristR);
      ball.object.position.set(at[0], at[1], behind ? -0.033 : touch ? 0.029 : at[2] < rig.at.chest[2] ? -0.026 : 0.079);
      ball.object.rotation.z = turn[0] * 0.74 + 0.19;
      if (touch && !behind) {
        this.contact.set(rig);
        this.scene.add(this.contact.mesh);
        ball.object.traverse((part) => {
          part.renderOrder = 3;
        });
      }
      this.scene.add(ball.object);
    }
    this.renderer.render(this.scene, this.camera);
    ctx.drawImage(this.renderer.domElement, x + x0 * scale, y - y1 * scale, w, h);
    this.contact.mesh.removeFromParent();
    piece.dispose();
    face?.dispose();
    ball?.dispose();
  }

  dispose(): void {
    this.film.dispose();
    this.contact.dispose();
    this.heads.dispose();
    for (const texture of this.cache.values()) texture.dispose();
    this.ball.flats.dispose();
    this.ball.ink.dispose();
    this.paper.dispose();
    this.renderer.dispose();
  }
}
