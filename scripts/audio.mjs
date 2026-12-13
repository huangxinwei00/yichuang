// Original looping soundscapes. No samples or network dependencies.
import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync("public/audio", { recursive: true });
const rate = 22050,
  duration = 24,
  TAU = 2 * Math.PI;
let seed = 256;
const rand = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
for (const name of ["strings", "rain", "stream", "bamboo"]) {
  const samples = rate * duration,
    buf = Buffer.alloc(44 + samples * 2);
  buf.write("RIFF");
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(samples * 2, 40);
  const wave = new Float64Array(samples);
  function voice(t, hz, length, amp, glide = 0) {
    for (let n = 0; n < length * rate; n++) {
      const x = n / rate,
        i = (Math.floor(t * rate) + n) % samples;
      wave[i] +=
        amp *
        Math.min(1, x * 200) *
        Math.exp((-6 * x) / length) *
        Math.sin(TAU * x * (hz + glide * x));
    }
  }
  if (name === "strings") {
    const score = [
      0, 7, 12, 14, 16, 19, 16, 12, 2, 9, 14, 19, 21, 24, 19, 16, 4, 7, 12, 16,
      14, 12, 9, 7, 0, 7, 12, 16, 14, 9, 7, 0,
    ];
    score.forEach((p, i) => {
      const f = 146.83 * 2 ** (p / 12);
      for (let h = 1; h <= 6; h++)
        voice(
          0.75 * i + 0.04 * (i % 3),
          f * h * (1 + 0.00016 * h * h),
          3.6 / Math.sqrt(h),
          0.29 / h,
        );
    });
  } else {
    let slow = 0,
      fast = 0;
    for (let i = 0; i < samples; i++) {
      const r = rand() - 0.5;
      slow = slow * 0.991 + r * 0.009;
      fast = fast * 0.8 + r * 0.2;
      wave[i] =
        name === "rain"
          ? 0.16 * r + 0.14 * fast
          : name === "stream"
            ? 0.42 * fast + 0.72 * slow
            : slow * (1 + 0.64 * Math.sin((TAU * 3 * i) / samples)) +
              0.035 * fast;
    }
    if (name === "stream")
      for (let i = 0; i < 450; i++)
        voice(
          rand() * duration,
          430 + rand() * 930,
          0.09 + rand() * 0.13,
          0.018 + rand() * 0.03,
          900,
        );
    if (name === "rain")
      for (let i = 0; i < 1200; i++)
        voice(
          rand() * duration,
          500 + rand() * 2900,
          0.03 + rand() * 0.06,
          0.02 + rand() * 0.05,
        );
    if (name === "bamboo")
      for (let i = 0; i < 14; i++)
        voice(rand() * duration, 1700 + rand() * 500, 0.23, 0.032, 1200);
  }
  wave.forEach((v, i) =>
    buf.writeInt16LE(Math.round(30000 * Math.tanh(v)), 44 + i * 2),
  );
  writeFileSync("public/audio/" + name + ".wav", buf);
}
