// Optional fixture authoring tool. The render CLI consumes verified alignment and does not load Whisper.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { pcmFromWave } from "./audio.mjs";

const { values: options } = parseArgs({
  options: {
    runtime: { type: "string" },
    models: { type: "string" },
    takes: { type: "string" },
    script: { type: "string" },
    output: { type: "string" },
    audit: { type: "boolean", default: false },
  },
});
for (const key of ["runtime", "models", "takes", "script", "output"]) {
  if (!options[key]) throw new Error(`Missing --${key}`);
}
const { pipeline, env, LogitsProcessor, LogitsProcessorList } = await import(
  pathToFileURL(resolve(options.runtime)).href
);
env.allowRemoteModels = false;
env.localModelPath = resolve(options.models) + sep;
const model = "Xenova/whisper-small";
const { beats } = JSON.parse(readFileSync(options.script, "utf8"));
const pipe = await pipeline("automatic-speech-recognition", model, {
  dtype: "q8",
  device: "cpu",
  session_options: { intraOpNumThreads: 3, interOpNumThreads: 1 },
});

class TranscriptTokens extends LogitsProcessor {
  constructor(tokens, prefixLength, eos) {
    super();
    this.tokens = tokens;
    this.prefixLength = prefixLength;
    this.eos = eos;
  }
  _call(sequence, logits) {
    const expected =
      this.tokens[sequence[0].length - this.prefixLength] ?? this.eos;
    logits.data.fill(-Infinity);
    logits.data[Number(expected)] = 0;
    return logits;
  }
}
const common = {
  return_timestamps: "word",
  language: "ta",
  task: "transcribe",
};
const constrained = [],
  unconstrained = [];
try {
  for (const [index, beat] of beats.entries()) {
    const file = readFileSync(join(options.takes, `${index}.wav`));
    if (
      file.readUInt16LE(22) !== 1 ||
      file.readUInt32LE(24) !== 16000 ||
      file.readUInt16LE(34) !== 16
    )
      throw new Error("Whisper fixture input must be mono 16 kHz PCM16 WAV");
    const samples = pcmFromWave(file);
    const tokens = pipe.tokenizer.encode(" " + beat.tamil, {
      add_special_tokens: false,
    });
    const processors = new LogitsProcessorList();
    // This model uses start + language + task + no-timestamps tokens. Attention still reads the actual audio.
    processors.push(
      new TranscriptTokens(tokens, 4, pipe.tokenizer.eos_token_id),
    );
    const aligned = await pipe(samples, {
      ...common,
      logits_processor: processors,
      max_new_tokens: tokens.length + 2,
    });
    if (aligned.text.trim() !== beat.tamil)
      throw new Error(
        `Whisper did not return the approved transcript for ${beat.id}`,
      );
    constrained.push(aligned);
    if (options.audit) unconstrained.push(await pipe(samples, common));
    writeFileSync(
      options.output,
      JSON.stringify({ constrained, unconstrained, model }, null, 2) + "\n",
    );
    console.log(`${beat.id}: ${aligned.chunks.length} word timings`);
  }
} finally {
  await pipe.dispose();
}
