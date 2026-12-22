import { Buffer } from "node:buffer";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { RenderInternals } from "@remotion/renderer";

const rate = 48000;
export const ff = (bin, args, encoding = "utf8") =>
  RenderInternals.callFf({
    bin,
    args,
    indent: false,
    logLevel: "error",
    binariesDirectory: null,
    options: {
      encoding,
      stripFinalNewline: false,
      maxBuffer: 96 * 1024 * 1024,
    },
  });

export function pcmFromWave(buffer) {
  for (let offset = 12; offset + 8 <= buffer.length;) {
    const length = buffer.readUInt32LE(offset + 4);
    if (buffer.toString("ascii", offset, offset + 4) === "data") {
      const count = Math.floor(
        Math.min(length, buffer.length - offset - 8) / 2,
      );
      return Float32Array.from(
        { length: count },
        (_, i) => buffer.readInt16LE(offset + 8 + i * 2) / 32768,
      );
    }
    offset += 8 + length + (length % 2);
  }
  throw new Error("Missing PCM audio");
}

export async function readAudio(path) {
  const { stdout } = await ff(
    "ffmpeg",
    [
      "-v",
      "error",
      "-threads",
      "1",
      "-i",
      path,
      "-vn",
      "-ac",
      "1",
      "-ar",
      String(rate),
      "-c:a",
      "pcm_s16le",
      "-f",
      "wav",
      "pipe:1",
    ],
    null,
  );
  return pcmFromWave(stdout);
}

export function writeWave(path, samples, sampleRate = rate, channels = 1) {
  const buffer = Buffer.alloc(44 + samples.length * channels * 2);
  buffer.write("RIFF");
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(channels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * channels * 2, 28);
  buffer.writeUInt16LE(channels * 2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(samples.length * channels * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    if (!Number.isFinite(samples[i]))
      throw new Error("Audio contains nonfinite samples");
    const sample = Math.round(
      Math.max(-1, Math.min(32767 / 32768, samples[i])) * 32768,
    );
    for (let channel = 0; channel < channels; channel++)
      buffer.writeInt16LE(sample, 44 + (i * channels + channel) * 2);
  }
  writeFileSync(path, buffer);
}

export function mixSamples(voice, music, effects, ambience, length) {
  const result = new Float32Array(length);
  const chunk = Math.round(rate * 0.01);
  const speech = Array.from(
    { length: Math.ceil(voice.length / chunk) },
    (_, block) => {
      let square = 0;
      for (
        let i = block * chunk;
        i < Math.min(voice.length, (block + 1) * chunk);
        i++
      )
        square += voice[i] ** 2;
      return Math.sqrt(square / chunk) > 0.017;
    },
  );
  const duck = speech.map((_, block) =>
    speech.slice(block, block + 6).some(Boolean),
  );
  let gain = 0.38;
  let peak = 0;
  for (let i = 0; i < length; i++) {
    const block = Math.floor(i / chunk);
    const talking = duck[block] ?? false;
    const target = talking ? 0.115 : 0.38;
    gain += (target - gain) * (talking ? 0.0015 : 0.00013);
    const fade = Math.min(1, i / (rate * 0.18), (length - i) / (rate * 0.3));
    const sample =
      0.88 * (voice[i] ?? 0) +
      fade *
        (gain * (music[i] ?? 0) +
          0.4 * (effects[i] ?? 0) +
          0.32 * (ambience[i] ?? 0));
    peak = Math.max(peak, Math.abs(sample));
    result[i] = sample;
  }
  if (peak > 0.96) for (let i = 0; i < length; i++) result[i] *= 0.96 / peak;
  return result;
}

export async function assertSpeech(path, expectedLength) {
  const voice = await readAudio(path);
  if (voice.length === 0 || voice.length > expectedLength)
    throw new Error("Voiceover does not fit the compiled episode");
  let power = 0;
  for (const value of voice) power += value * value;
  if (Math.sqrt(power / voice.length) < 0.008)
    throw new Error("Narration appears silent");
  return voice;
}

export async function measureLoudness(path) {
  const { stderr } = await ff("ffmpeg", [
    "-hide_banner",
    "-nostats",
    "-threads",
    "1",
    "-i",
    path,
    "-vn",
    "-af",
    "loudnorm=I=-14:TP=-2:LRA=7:print_format=json",
    "-f",
    "null",
    "-",
  ]);
  const found = stderr.match(/\{\s*"input_i"[\s\S]+?\}/);
  if (!found) throw new Error("FFmpeg returned no loudness measurement");
  const raw = JSON.parse(found[0]);
  const numeric = Object.fromEntries(
    Object.entries(raw)
      .filter(([key]) => key !== "normalization_type")
      .map(([key, value]) => [key, Number(value)]),
  );
  if (!Number.isFinite(numeric.input_i) || !Number.isFinite(numeric.input_tp))
    throw new Error("Cannot normalize silent audio");
  return numeric;
}

export async function mixAudio(resolved, durationSeconds, folder) {
  mkdirSync(folder, { recursive: true });
  const length = Math.round(durationSeconds * rate);
  const voice = await assertSpeech(resolved.voice, length);
  const music = await readAudio(resolved.music);
  const effects = await readAudio(resolved.effects);
  const ambience = await readAudio(resolved.ambience);
  const raw = join(folder, "unmastered.wav");
  writeWave(raw, mixSamples(voice, music, effects, ambience, length), rate, 2);
  const stats = await measureLoudness(raw);
  const mixed = join(folder, "mixed.wav");
  const filter = `loudnorm=I=-14:TP=-2:LRA=7:measured_I=${stats.input_i}:measured_TP=${stats.input_tp}:measured_LRA=${stats.input_lra}:measured_thresh=${stats.input_thresh}:offset=${stats.target_offset}:linear=true`;
  await ff("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-threads",
    "1",
    "-i",
    raw,
    "-af",
    filter,
    "-ar",
    String(rate),
    "-ac",
    "2",
    "-c:a",
    "pcm_s16le",
    mixed,
  ]);
  const loudness = await measureLoudness(mixed);
  if (Math.abs(loudness.input_i + 14) > 0.7 || loudness.input_tp > -1)
    throw new Error(`Mix loudness out of range: ${JSON.stringify(loudness)}`);
  const details = {
    integratedLufs: loudness.input_i,
    truePeakDbtp: loudness.input_tp,
    loudnessRange: loudness.input_lra,
    rate,
    channels: 2,
    mixing:
      "Narration RMS gate with a 50 ms look-ahead, gain smoothing, and two-pass FFmpeg loudness normalization",
  };
  writeFileSync(
    join(folder, "mix-metrics.json"),
    JSON.stringify(details, null, 2) + "\n",
  );
  return { mixed, details };
}

export function assertAlignmentSource(alignment, digest) {
  if (
    alignment.voiceSha256 !== digest ||
    !alignment.method ||
    !Array.isArray(alignment.words) ||
    !alignment.words.length
  )
    throw new Error(
      "Word alignment is missing or was produced for a different narration file",
    );
}

export function readAudioJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}
