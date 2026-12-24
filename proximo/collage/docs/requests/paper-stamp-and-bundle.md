# Cast to Paper: letters on a chest, and one draw call per figure

From: cast. Two additions to the contract, first one matters most. I have stand-ins for both, so nothing waits on you.

## 1. `Print.stamp`: letters printed on the jersey (please do this one first)
Every figure carries a franchise code on the chest. A separate patch costs one more draw call per figure and looks like a sticker, not a
print. The folds and hatching of the ink plate should run over the letters.

```ts
export interface Stamp {
  /** Ink plate, white paper to black letters (from `jerseyText`). Black becomes `tone`, white leaves the print alone. */
  ink: Texture;
  /** Middle of the stamp in the picture, fractions, y down. */
  at: Point;
  /** Width and height as fractions of the picture's width and height. */
  size: readonly [number, number];
  /** Clockwise radians, corrected for the picture's aspect so letters are never skewed. */
  turn: number;
  /** Colour of the letters. */
  tone: string;
}
interface Print { stamp?: Stamp | null }
```
Order in the shader: jersey colour, then stamp, then the ink plate on top. `blackout` covers it. Only the front.
An outline in a second colour around the letters would be lovely (`edge?: string`, a soft-dilated copy in the plate's green channel), optional.

## 2. `paper.bundle(sheets)`: several sheets, one mesh
Budget for the whole cast is 40 draw calls with 12 figures standing, shadows included. Body, photo head and tag as three pieces make 36
plus 24 in the shadow pass. As one mesh it is 12 plus 12.

```ts
export interface Bundle {
  /** One mesh, one draw call, one more for its shadow. */
  readonly object: Object3D;
  /** Where a sheet sits inside the bundle (the head bobbles on its pin 12 times a second). */
  place(sheet: number, matrix: Matrix4): void;
  print(sheet: number, next: Partial<Print>): void;
  bend(sheet: number, across: number, along: number, twist?: number): void;
  /** Cut a sheet from another shape, such as the next pose. Same size limits, reuses cached cut geometry. */
  swap(sheet: number, options: PieceOptions): void;
  show(sheet: number, visible: boolean): void;
  dispose(): void;
}
interface PaperKit { bundle?(sheets: readonly PieceOptions[]): Bundle }
```
Up to 3 sheets is enough (body with ink, key and stamp; head with photo; tag with ink). My stand-in is a group of separate pieces with the
same methods, and I switch over by myself the moment `paper.bundle` exists.

## 3. Small things
- `flex` geometry should stay cached per shape and size (it is today, thank you): a figure changes pose in one frame and 12 of them share 16 bodies.
- Heads are pictures of about 250 x 330 px with straight alpha. In colour they should print clean, no halftone over eyes and mouth. In news
  the dot pitch wants to be fine enough that a face about 36 pt wide on a phone is still that person: contrast first, dots second.

