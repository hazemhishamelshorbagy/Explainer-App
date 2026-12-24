import { encodeWav } from "@/core/wav";

const SAMPLE_RATE = 48_000;

/**
 * Turns any audio the browser understands into a mono WAV. Browser recordings
 * (WebM) don't say how long they are, and scenes need the exact length.
 */
export async function toWav(source: Blob): Promise<Blob> {
  const context = new AudioContext({ sampleRate: SAMPLE_RATE });
  try {
    const audio = await context.decodeAudioData(await source.arrayBuffer());
    const mono = new Float32Array(audio.length);
    for (let channel = 0; channel < audio.numberOfChannels; channel++) {
      const samples = audio.getChannelData(channel);
      for (let i = 0; i < samples.length; i++) mono[i] += samples[i] / audio.numberOfChannels;
    }
    return new Blob([encodeWav(mono, audio.sampleRate)], { type: "audio/wav" });
  } finally {
    await context.close();
  }
}
