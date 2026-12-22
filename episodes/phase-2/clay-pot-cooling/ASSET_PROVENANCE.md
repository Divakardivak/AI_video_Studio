# Asset provenance · Marma360 clay pot episode

| Asset | Source and rights record |
| --- | --- |
| Script and storyboard | Original CreatorFlow AI production material for the owner. Scientific references are cited in `CREATIVE_REVIEW.md`. |
| Meena, courtyard, study room, props, and diagrams | Original vector artwork in `packages/animation-2d/src/`. The cast manifest pins Meena’s rig data and artwork with a SHA-256 fingerprint. No stock images or clips are used. |
| `assets/narration-ta.wav` | Locally synthesized Tamil narration for the original script with the [Piper Tamil Rasa Male voice by Tinisoft](https://huggingface.co/tinisoft/piper-ta_IN-rasa_male-medium), trained on [AI4Bharat Rasa expressive speech](https://huggingface.co/datasets/ai4bharat/Rasa). The voice card specifies [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The generated audio was resampled, assembled with pauses, and normalized in the mix. The `.onnx` checkpoint fingerprint is `0df057808d684ce59e3fd1cb02d6bfd5ef860d14a9e3c515c65ca5c61062ce39`. The voice is a narrator, with no claim that the speech is a recording of the source speaker. |
| `alignment.json` / `alignment-evidence.json` | Local [Whisper-small ONNX](https://huggingface.co/Xenova/whisper-small), based on [OpenAI Whisper](https://github.com/openai/whisper), with word boundaries extracted from cross-attention to the approved transcript. The evidence includes an unconstrained transcript for comparison and preserves the detected boundaries. |
| `assets/music.wav`, `assets/effects.wav`, `assets/ambience.wav` | Original synthesized stems, generated locally from `assets/make_stems.py`. No external music or sample library. |
| Noto Sans Tamil | Bundled by `@fontsource/noto-sans-tamil`. Copyright The Noto Project Authors. [SIL Open Font License 1.1](https://github.com/notofonts/tamil/blob/main/OFL.txt). |

Credit for a future owner-approved release: “Tamil narration synthesized with Tinisoft’s Piper Rasa Male voice, trained on AI4Bharat Rasa, CC BY 4.0.”
