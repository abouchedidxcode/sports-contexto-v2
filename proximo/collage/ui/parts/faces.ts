/** Photo heads of players the game has already uncovered. Nothing here may be called with a name the player does not know yet. */
interface FaceIndex { v: string; items: Record<string, unknown> }

let index: Promise<FaceIndex | null> | null = null;
const photos = new Map<string, Promise<HTMLImageElement | null>>();
const KEPT = 16;

const book = (): Promise<FaceIndex | null> => (index ??= fetch("/collage/faces/faces.json")
  .then((reply) => (reply.ok ? (reply.json() as Promise<FaceIndex>) : null))
  .catch(() => null));

function load(address: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = address;
  });
}

/** The cut-out photo, or null when there is none and the head stays blank paper. */
export async function photoOf(id: string): Promise<HTMLImageElement | null> {
  const known = photos.get(id);
  if (known) return known;
  const work = book().then((found) => (found && id in found.items ? load(`/collage/faces/${encodeURIComponent(id)}.webp?v=${found.v}`) : null));
  photos.set(id, work);
  if (photos.size > KEPT) photos.delete(photos.keys().next().value as string);
  return work;
}
