// Writes the app's own sound effects to assets/sounds. Run: node scripts/make-sounds.mjs
import { writeFileSync } from "node:fs";

const RATE = 44100;
const TAU = Math.PI * 2;

// A fixed random sequence, so running this twice gives identical files.
let seed = 7;
const noise = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return (seed / 1073741824) - 1;
};
const bell = (t, start, pitch, fade) =>
  t < start ? 0 : (Math.sin(TAU * pitch * (t - start)) + 0.35 * Math.sin(TAU * pitch * 2.76 * (t - start))) * Math.exp(-(t - start) * fade);

let low = 0;
const lowNoise = (amount) => (low += (noise() - low) * amount);

const sounds = {
  pop: [0.14, (t) => Math.sin(TAU * (380 * t + 2600 * t * t)) * Math.exp(-t * 30)],
  click: [0.06, (t) => noise() * Math.exp(-t * 260) + 0.5 * Math.sin(TAU * 1900 * t) * Math.exp(-t * 180)],
  whoosh: [0.55, (t, length) => lowNoise(0.04 + 0.3 * Math.sin((Math.PI * t) / length)) * Math.sin((Math.PI * t) / length) ** 2 * 2],
  ding: [1.2, (t) => bell(t, 0, 1320, 4)],
  success: [0.9, (t) => bell(t, 0, 660, 8) + bell(t, 0.12, 880, 8) + bell(t, 0.24, 1320, 5)],
  error: [0.5, (t) => Math.sign(Math.sin(TAU * (t < 0.2 ? 220 : 165) * t)) * 0.5 * Math.min(1, t * 200) * (t < 0.2 ? 1 : Math.exp(-(t - 0.2) * 9))],
  typing: [1.2, (t) => {
    const key = [0, 0.13, 0.24, 0.4, 0.51, 0.66, 0.77, 0.94, 1.06].findLast((start) => t >= start);
    return noise() * Math.exp(-(t - key) * 150) * (0.6 + 0.4 * Math.sin(key * 50));
  }],
  boom: [1.1, (t) => Math.sin(TAU * (48 * t + 9 * (1 - Math.exp(-t * 9)))) * Math.exp(-t * 4)],
};

for (const [name, [length, draw]] of Object.entries(sounds)) {
  low = 0;
  const samples = Array.from({ length: Math.round(length * RATE) }, (_, i) => draw(i / RATE, length));
  const peak = Math.max(...samples.map(Math.abs));
  const data = Buffer.alloc(44 + samples.length * 2);
  data.write("RIFF", 0);
  data.writeUInt32LE(36 + samples.length * 2, 4);
  data.write("WAVEfmt ", 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write("data", 36);
  data.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, i) => {
    const fadeOut = Math.min(1, (samples.length - i) / 400); // no click at the end
    data.writeInt16LE(Math.round((sample / peak) * 0.8 * fadeOut * 32767), 44 + i * 2);
  });
  writeFileSync(new URL(`../assets/sounds/builtin-${name}.wav`, import.meta.url), data);
}
