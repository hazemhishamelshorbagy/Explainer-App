const HEADER_BYTES = 44;

/** Encodes mono samples (-1 to 1) as a 16-bit PCM WAV file. */
export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(HEADER_BYTES + samples.length * 2);
  const view = new DataView(buffer);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  ascii(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(HEADER_BYTES + i * 2, Math.round(clamped * 32767), true);
  }
  return buffer;
}

/**
 * Length of a WAV file made by `encodeWav`, or null if the bytes are anything
 * else. The server uses this so it never has to trust a length sent by a client.
 */
export function wavDurationMs(bytes: ArrayBuffer): number | null {
  if (bytes.byteLength <= HEADER_BYTES) return null;
  const view = new DataView(bytes);
  const ascii = (offset: number, length: number) => String.fromCharCode(...new Uint8Array(bytes, offset, length));
  if (ascii(0, 4) !== "RIFF" || ascii(8, 8) !== "WAVEfmt " || ascii(36, 4) !== "data") return null;
  const byteRate = view.getUint32(28, true);
  const dataBytes = view.getUint32(40, true);
  if (byteRate === 0 || dataBytes === 0 || dataBytes > bytes.byteLength - HEADER_BYTES) return null;
  return (dataBytes / byteRate) * 1000;
}

/** The samples of a WAV file made by `encodeWav`, or null if the bytes are anything else. */
export function readWav(bytes: ArrayBuffer): { samples: Float32Array; sampleRate: number } | null {
  if (wavDurationMs(bytes) === null) return null;
  const view = new DataView(bytes);
  if (view.getUint16(20, true) !== 1 || view.getUint16(22, true) !== 1 || view.getUint16(34, true) !== 16) return null;
  const samples = new Float32Array(Math.floor(view.getUint32(40, true) / 2));
  for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(HEADER_BYTES + i * 2, true) / 32768;
  return { samples, sampleRate: view.getUint32(24, true) };
}
