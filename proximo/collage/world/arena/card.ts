import { BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, Uint16BufferAttribute } from "three";
import { dice, type Dice } from "../print/dice";

export type Point = readonly [number, number];
export type Layer = "wall" | "back" | "middle" | "front" | "sides";
const STRIDE = 12;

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
    this.vertices.push(this.x + x*this.dx, y, this.z + x*this.dz,
      (ink >> 16)/255, ((ink >> 8)&255)/255, (ink&255)/255, shade,
      -this.dz, this.dx, this.delay, this.loose, this.order);
  }

  /** Corners in reading order around the edge. Subdivide large sheets so the page can roll. */
  quad(ink: number, shade: number, a: Point, b: Point, c: Point, d: Point): void {
    this.order++;
    const span = this.name === "wall" ? 1.3 : 2;
    const nx = Math.ceil(Math.max(.1,Math.abs(a[0]-b[0]),Math.abs(d[0]-c[0]))/span);
    const ny = this.name === "wall" ? Math.ceil(Math.max(.1,Math.abs(a[1]-d[1]),Math.abs(b[1]-c[1]))/span) : 1;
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

  finish(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.name = this.name;
    const data = new InterleavedBuffer(Float32Array.from(this.vertices), STRIDE);
    geometry.setAttribute("position", new InterleavedBufferAttribute(data,3,0));
    geometry.setAttribute("tint", new InterleavedBufferAttribute(data,4,3));
    geometry.setAttribute("fold", new InterleavedBufferAttribute(data,4,7));
    geometry.setAttribute("layer", new InterleavedBufferAttribute(data,1,11));
    geometry.setIndex(new Uint16BufferAttribute(this.indices,1));
    return geometry;
  }
}
