import { z } from "zod";

export const wordSchema = z.strictObject({
  text: z.string().trim().min(1).max(100),
  startMs: z.number().int().min(0).max(180000),
  endMs: z.number().int().min(1).max(180000),
});
export const captionSchema = z.strictObject({
  words: z.array(wordSchema).min(1).max(20),
  translation: z.string().trim().min(1).max(140),
});
export const captionModeSchema = z.enum(["ta", "en", "bilingual", "off"]);
export type CaptionMode = z.infer<typeof captionModeSchema>;
export type Caption = z.infer<typeof captionSchema>;
export type Word = z.infer<typeof wordSchema>;

export function validateCaptions(captions: Caption[], durationMs: number) {
  let previousEnd = 0;
  for (const { words } of captions) {
    for (const { startMs, endMs } of words) {
      if (startMs < previousEnd || endMs <= startMs || endMs > durationMs) {
        throw new Error(
          "Caption words must have ordered, nonoverlapping intervals inside the narration",
        );
      }
      previousEnd = endMs;
    }
  }
}

export function activeCaption(captions: Caption[], milliseconds: number) {
  return captions.find(
    ({ words }) =>
      milliseconds >= words[0]!.startMs && milliseconds < words.at(-1)!.endMs,
  );
}

export function captionLines(
  caption: Caption,
  mode: CaptionMode,
  language: "ta" | "en",
) {
  const original = caption.words.map(({ text }) => text).join(" ");
  const tamil = language === "ta" ? original : caption.translation;
  const english = language === "en" ? original : caption.translation;
  if (mode === "bilingual") return [tamil, english];
  if (mode === "ta") return [tamil];
  if (mode === "en") return [english];
  return [];
}

function timestamp(value: number, separator: "," | ".") {
  return new Date(value).toISOString().slice(11, 23).replace(".", separator);
}

export function writeSubtitles(
  captions: Caption[],
  mode: Exclude<CaptionMode, "off">,
  language: "ta" | "en",
  format: "srt" | "vtt",
) {
  const sep = format === "srt" ? "," : ".";
  const result = captions
    .map((caption, index) => {
      const bounds = `${timestamp(caption.words[0]!.startMs, sep)} --> ${timestamp(caption.words.at(-1)!.endMs, sep)}`;
      const text = captionLines(caption, mode, language).join("\n");
      return (format === "srt" ? `${index + 1}\n` : "") + `${bounds}\n${text}`;
    })
    .join("\n\n");
  return (format === "vtt" ? "WEBVTT\n\n" : "") + result + "\n";
}
