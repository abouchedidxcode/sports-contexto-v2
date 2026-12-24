/**
 * Notes every big typed array the page makes, and the calls that made it. The page's own process is mostly these: pictures and shapes worked out in
 * code. Only for finding out who; it is not in the page when memory is measured against the bar.
 */
export interface Block { bytes: number; stack: string; held: boolean }
declare global { interface Window { __blocks?: () => Block[] } }

function watchArrays(): void {
  if (window.__blocks || window.top !== window) return;
  const made: { ref: WeakRef<object>; bytes: number; stack: string }[] = [];
  const note = (block: { byteLength: number; buffer?: ArrayBufferLike }): void => {
    if (block.byteLength >= 65_536) made.push({ ref: new WeakRef(block.buffer ?? block), bytes: block.byteLength, stack: new Error().stack ?? "" });
  };
  const page = window as unknown as Record<string, unknown>;
  for (const name of ["ArrayBuffer", "Uint8Array", "Uint8ClampedArray", "Uint16Array", "Uint32Array", "Int8Array", "Int16Array", "Int32Array", "Float32Array", "Float64Array"]) {
    page[name] = new Proxy(page[name] as new (...args: unknown[]) => { byteLength: number }, {
      construct(real, args, asked): object {
        const block = Reflect.construct(real, args, asked) as { byteLength: number; buffer?: ArrayBufferLike };
        /* A view on a buffer that is already known costs nothing. */
        if (!(args[0] instanceof ArrayBuffer)) note(block);
        return block;
      },
    });
  }
  const pen = CanvasRenderingContext2D.prototype;
  const read = pen.getImageData;
  pen.getImageData = function (...args: Parameters<typeof read>): ImageData { const picture = read.apply(this, args); note(picture.data); return picture; };
  Object.defineProperty(window, "__blocks", { value: (): Block[] => made.map(({ ref, bytes, stack }) => ({ bytes, stack, held: ref.deref() !== undefined })) });
}
export const ARRAYS = `(${watchArrays.toString()})()`;
