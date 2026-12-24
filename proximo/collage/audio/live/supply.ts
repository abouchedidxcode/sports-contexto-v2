import type { Supplier } from "../shelf/shelf";

const FOLDER = "/collage/audio/";

/** Samples at the rate the file was made for take less memory. Browsers that refuse low rates get the usual one. */
async function decodeAt(data: ArrayBuffer, rate: number): Promise<AudioBuffer> {
  try {
    return await new OfflineAudioContext(1, 1, rate).decodeAudioData(data.slice(0));
  } catch {
    return new OfflineAudioContext(1, 1, 48_000).decodeAudioData(data);
  }
}

/** The real files, from our own server. Decoding needs no speaker, so it can be done long before the first tap. */
export const supplier: Supplier = {
  async fetch(file, urgent) {
    const reply = await fetch(FOLDER + file, { priority: urgent ? "auto" : "low" });
    if (!reply.ok) throw new Error(`${file}: ${reply.status}`);
    return reply.arrayBuffer();
  },
  decode: decodeAt,
};
