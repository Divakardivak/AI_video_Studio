"""Generate Tamil & English narration (edge-tts) + original synthesized SFX & music for the 10s 3D sheep demo."""
import asyncio
import math
import random
import struct
import subprocess
import wave
from pathlib import Path
import edge_tts
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
BASE = Path(__file__).resolve().parent.parent
AUDIO_DIR = BASE / "public" / "audio"
SUB_DIR = BASE / "public" / "subtitles"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)
SUB_DIR.mkdir(parents=True, exist_ok=True)

RATE = 48000

TA_TEXT = "பச்சை வயலில் குட்டி ஆட்டுக்குட்டி நடந்து புல் மேய்கிறது."
EN_TEXT = "Then it lifts its head and looks around happily!"

def write_wav(path: Path, samples: list[float], peak_norm: float = 0.72):
    peak = max((abs(x) for x in samples), default=1.0) or 1.0
    scale = min(1.0, peak_norm / peak)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(RATE)
        wf.writeframes(
            b"".join(
                struct.pack("<h", round(max(-1.0, min(32767 / 32768, x * scale)) * 32768))
                for x in samples
            )
        )
    print(f"Wrote {path.name} ({len(samples)/RATE:.2f}s)")

def make_music(duration: float = 11.0):
    n = int(duration * RATE)
    buf = [0.0] * n
    # Gentle pastoral C-major melody
    notes = [(261.63, 0.5), (329.63, 0.5), (392.00, 0.5), (523.25, 0.5),
             (440.00, 0.5), (392.00, 0.5), (329.63, 0.5), (293.66, 0.5)]
    t_cur = 0.0
    idx = 0
    while t_cur < duration:
        hz, beat = notes[idx % len(notes)]
        st = int(t_cur * RATE)
        ln = int(min(beat * 1.4, duration - t_cur) * RATE)
        for i in range(ln):
            t = i / RATE
            env = min(1.0, t / 0.02) * math.exp(-3.2 * t)
            buf[st + i] += 0.25 * env * (0.75 * math.sin(math.tau * hz * t) + 0.25 * math.sin(math.tau * hz * 2 * t))
        if idx % 4 == 0:
            bass = 130.81 if (idx % 8 == 0) else 196.0
            bln = int(min(2.0, duration - t_cur) * RATE)
            for i in range(bln):
                t = i / RATE
                env = min(1.0, t / 0.15) * math.exp(-1.1 * t)
                buf[st + i] += 0.12 * env * math.sin(math.tau * bass * t)
        t_cur += beat
        idx += 1
    write_wav(AUDIO_DIR / "meadow_music.wav", buf, 0.55)

def make_ambience(duration: float = 10.5):
    n = int(duration * RATE)
    buf = [0.0] * n
    rng = random.Random(42)
    lp = 0.0
    for i in range(n):
        t = i / RATE
        lp = 0.992 * lp + 0.008 * rng.uniform(-1, 1)
        breeze = 0.25 * lp * (0.7 + 0.3 * math.sin(t * 0.9))
        # Occasional gentle distant bird chirp
        chirp = 0.0
        for ct in (1.4, 3.8, 6.2, 8.7):
            dt = t - ct
            if 0 <= dt < 0.14:
                f = 2200 + 750 * math.sin(dt * 38)
                chirp += 0.14 * math.sin(math.pi * dt / 0.14) * math.sin(math.tau * f * dt)
        buf[i] = breeze + chirp
    write_wav(AUDIO_DIR / "sfx_meadow_ambience.wav", buf, 0.45)

def make_sheep_baa(duration: float = 0.95):
    n = int(duration * RATE)
    buf = [0.0] * n
    for i in range(n):
        t = i / RATE
        p = t / duration
        # Warm stylized bleat with gentle vibrato
        vib = math.sin(math.tau * 7.2 * t) * 18.0
        f0 = 310.0 - 45.0 * p + vib
        env = math.sin(math.pi * p) ** 0.7 * (0.72 + 0.28 * math.sin(math.tau * 18.0 * t))
        sig = (
            0.55 * math.sin(math.tau * f0 * t)
            + 0.30 * math.sin(math.tau * f0 * 2.0 * t)
            + 0.18 * math.sin(math.tau * f0 * 3.0 * t)
            + 0.08 * math.sin(math.tau * f0 * 4.0 * t)
        )
        buf[i] = env * sig
    write_wav(AUDIO_DIR / "sfx_sheep_baa.wav", buf, 0.52)

async def make_tts(text: str, voice: str, out_wav: Path):
    tmp_mp3 = out_wav.with_suffix(".mp3")
    comm = edge_tts.Communicate(text, voice, rate="-6%", pitch="+2Hz")
    await comm.save(str(tmp_mp3))
    subprocess.run(
        [FFMPEG, "-y", "-i", str(tmp_mp3), "-ar", str(RATE), "-ac", "1", "-c:a", "pcm_s16le", str(out_wav)],
        capture_output=True, check=True
    )
    tmp_mp3.unlink(missing_ok=True)
    print(f"Generated TTS {out_wav.name} ({voice})")

def write_srt():
    srt = (
        "1\n00:00:00,400 --> 00:00:05,600\n"
        f"{TA_TEXT}\nThe little sheep walks through the green farmland and grazes.\n\n"
        "2\n00:00:05,900 --> 00:00:09,600\n"
        "பின்னர் தலையை உயர்த்தி சுற்றிலும் அழகாகப் பார்க்கிறது!\n"
        f"{EN_TEXT}\n"
    )
    (SUB_DIR / "sheep-demo-10s.srt").write_text(srt, encoding="utf-8")
    print("Wrote sheep-demo-10s.srt")

async def main():
    make_music(11.0)
    make_ambience(10.5)
    make_sheep_baa(0.95)
    await make_tts(TA_TEXT, "ta-IN-PallaviNeural", AUDIO_DIR / "sheep_narration_ta.wav")
    await make_tts(EN_TEXT, "en-IN-NeerjaNeural", AUDIO_DIR / "sheep_narration_en.wav")
    write_srt()
    print("All audio assets ready!")

if __name__ == "__main__":
    asyncio.run(main())
