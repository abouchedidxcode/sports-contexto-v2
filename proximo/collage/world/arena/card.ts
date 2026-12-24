import { BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, Uint16BufferAttribute } from "three";
import { PAGE_LENGTH, WING_X } from "../layout";
import { dice, type Dice } from "../print/dice";

export type Point = readonly [number, number];
export type Layer = "wall" | "back" | "middle" | "front" | "sides";
const STRIDE = 18;

/** A batch of flat prints. Local x walks along the hinge, y rises from it. */
export class Card {
  private vertices: number[] = [];
  private indices: number[] = [];
  private order = 0;
  private dx = 1;
  private dz = 0;
  private x = 0;
  private z = 0.032;
  private delay = 0;
  loose = 0;
  /** Alternate placement in portrait. A negative scale switches sides in one step. */
  pocket: readonly [number, number, number] = [0,0,1];
  /** Rotation centre of a moving part. The third pivot coordinate distinguishes this from the moon. */
  spindle: Point | null = null;
  moon = false;
  readonly roll: Dice;
  constructor(readonly name: Layer, seed: number) { this.roll = dice(seed); }

  hinge(z: number, delay = 0, x = 0, angle = 0): void {
    this.x = x;
    this.z = z;
    this.delay = delay;
    this.dx = Math.cos(angle);
    this.dz = Math.sin(angle);
    this.loose = this.order = 0;
  }

  private vertex(x: number, y: number, ink: number, shade: number): void {
    // Clip the tips of broad strokes to their stock before the page curls.
    if (this.name === "wall") {
      x = Math.max(-WING_X,Math.min(WING_X,x));
      y = Math.min(PAGE_LENGTH,y);
    }
    this.vertices.push(this.x + x*this.dx, Math.max(0,y), this.z + x*this.dz,
      (ink >> 16)/255, ((ink >> 8)&255)/255, (ink&255)/255, shade,
      -this.dz, this.dx, this.delay, this.loose, this.order, this.pocket[0], this.pocket[1], this.pocket[2],
      this.spindle?.[0] ?? 0, this.spindle?.[1] ?? 0, this.moon ? -1 : this.spindle ? 1 : 0);
  }

  /** Corners in reading order around the edge. Subdivide large sheets so the page can roll. */
  quad(ink: number, shade: number, a: Point, b: Point, c: Point, d: Point): void {
    this.order++;
    const span = this.name === "wall" ? 1.3 : 2;
    const nx = Math.ceil(Math.max(.1,Math.abs(a[0]-b[0]),Math.abs(d[0]-c[0]),Math.abs(a[1]-b[1]),Math.abs(d[1]-c[1]))/span);
    const ny = this.name === "wall" ? Math.ceil(Math.max(.1,Math.abs(a[1]-d[1]),Math.abs(b[1]-c[1]),Math.abs(a[0]-d[0]),Math.abs(b[0]-c[0]))/span) : 1;
    for (let j=0; j<=ny; j++) {
      const v = j/ny;
      const x1 = a[0]+v*(d[0]-a[0]), y1 = a[1]+v*(d[1]-a[1]);
      const x2 = b[0]+v*(c[0]-b[0]), y2 = b[1]+v*(c[1]-b[1]);
      for (let i=0; i<=nx; i++) {
        const k = this.vertices.length / STRIDE;
        this.vertex(x1+(x2-x1)*i/nx,y1+(y2-y1)*i/nx,ink,shade);
        if (j && i) this.indices.push(k-nx-2,k-nx-1,k,k,k-1,k-nx-2);
      }
    }
  }

  box(ink: number, shade: number, x: number, y: number, w: number, h: number): void {
    this.quad(ink,shade,[x,y],[x+w,y],[x+w,y+h],[x,y+h]);
  }

  line(ink: number, shade: number, x: number, y: number, u: number, v: number, w: number, end = w*.82): void {
    const scale = .5/(Math.hypot(u-x,v-y)||1);
    const a = (y-v)*scale, b = (u-x)*scale;
    this.quad(ink,shade,[x+a*w,y+b*w],[u+a*end,v+b*end],[u-a*end,v-b*end],[x-a*w,y-b*w]);
  }

  /** Small convex scissor cuts, in order around the outside. */
  cut(ink: number, shade: number, ...xy: number[]): void {
    this.order++;
    const start = this.vertices.length/STRIDE;
    for (let i=0; i<xy.length; i+=2) {
      this.vertex(xy[i]!,xy[i+1]!,ink,shade);
      if (i>=4) this.indices.push(start,start+i/2-1,start+i/2);
    }
  }

  oval(ink: number, shade: number, x: number, y: number, rx: number, ry: number, n = 10): void {
    this.order++;
    const start = this.vertices.length/STRIDE;
    for (let i=0; i<n; i++) {
      const a = (i+.26)*Math.PI*2/n;
      this.vertex(x+rx*Math.cos(a),y+ry*Math.sin(a),ink,shade);
      if (i>=2) this.indices.push(start,start+i-1,start+i);
    }
  }

  /** Exposed core along a long strip. Rough cuts alternate with clean pulls. */
  fray(x: number, end: number, at: (x: number) => number, width: number, ink = 0xb5aa99): void {
    let h = at(x), w = .004;
    const steps = Math.ceil(Math.abs(end-x)*8), stride = (end-x)/steps;
    for (let i=1; i<=steps; i++) {
      const u = x+stride, y = at(u)+width*(this.roll()-.5)*1.4;
      const t = width*(.13+this.roll()**2*1.7);
      this.quad(ink,.1,[x,h],[u,y],[u,y+t],[x,h+w]);
      x = u; h = y; w = t;
    }
  }

  /** Narrow contact shadow at the glued foot. It stays on the floor when the card folds. */
  foot(x: number, width: number, reach: number): void {
    const start=this.vertices.length/STRIDE;
    const [u,v]=[this.x,this.z];
    this.order++;
    this.vertex(x,0,0x090807,.13);
    this.vertex(x+width,0,0x090807,.13);
    this.x-=this.dz*reach; this.z+=this.dx*reach;
    this.vertex(x+width+.07,0,0x090807,.54);
    this.vertex(x+.15,0,0x090807,.54);
    this.x=u; this.z=v;
    this.indices.push(start,start+1,start+2,start,start+2,start+3);
  }

  finish(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.name = this.name;
    const data = new InterleavedBuffer(Float32Array.from(this.vertices), STRIDE);
    geometry.setAttribute("position", new InterleavedBufferAttribute(data,3,0));
    geometry.setAttribute("tint", new InterleavedBufferAttribute(data,4,3));
    geometry.setAttribute("fold", new InterleavedBufferAttribute(data,4,7));
    geometry.setAttribute("layer", new InterleavedBufferAttribute(data,1,11));
    geometry.setAttribute("narrow", new InterleavedBufferAttribute(data,3,12));
    geometry.setAttribute("pivot", new InterleavedBufferAttribute(data,3,15));
    geometry.setIndex(new Uint16BufferAttribute(this.indices,1));
    return geometry;
  }
}
