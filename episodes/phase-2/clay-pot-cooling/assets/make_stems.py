"""Generate the original music, effects, and ambient beds for this local fixture."""
import json
import math
import random
import struct
import wave
from pathlib import Path

HERE = Path(__file__).parent
RATE = 24000
timeline = json.loads((HERE.parent / "alignment-evidence.json").read_text())
duration = timeline["renderFrames"] / 30
beats = [record["startFrame"] / 30 for record in timeline["beatRanges"]]
frames = round(RATE * duration)
scenes = json.loads((HERE.parent / "scene-plan.json").read_text())["scenes"]
hook = scenes[0]["payload"]
payoff = scenes[-1]["payload"]
walk = hook["actors"][0]["actions"][0]
steps = [(walk["start"] + (walk["end"] - walk["start"]) * p) / 30 for p in (.13, .40, .67)]
contact = [(beats[0] + hook["interactions"][0][key] / 30) for key in ("grip","release")]
contact += [(beats[-1] + payoff["interactions"][0][key] / 30) for key in ("grip","release")]
music = [0.0] * frames
effects = [0.0] * frames
ambience = [0.0] * frames
rng = random.Random(2316)


def place(track, at, seconds, synth):
    start = round(at * RATE)
    for i in range(min(round(seconds * RATE), frames - start)):
        track[start + i] += synth(i / RATE, seconds)


def pluck(t, length, frequency, gain):
    onset = min(1, t / .045)
    fade = min(1, (length - t) / .17)
    fundamental = math.sin(math.tau * frequency * t)
    upper = .28 * math.sin(math.tau * frequency * 2.01 * t)
    return gain * onset * fade * math.exp(-2.5 * t) * (fundamental + upper)


progression = [(146.83, 220, 293.66), (130.81, 196, 261.63), (110, 164.81, 220), (146.83, 196, 261.63)]
for bar in range(math.ceil(duration / 4)):
    low, mid, high = progression[bar % len(progression)]
    for index, (offset, note) in enumerate(((.0, low), (.82, mid), (1.64, high), (2.7, mid))):
        place(music, bar * 4 + offset, 1.18,
              lambda t, length, hz=note, amp=.116 if index == 0 else .086: pluck(t, length, hz, amp))
        place(music, bar * 4 + offset + .21, .76,
              lambda t, length, hz=note: pluck(t, length, hz, .024))

filtered = 0.0
for i in range(frames):
    t = i / RATE
    filtered = .987 * filtered + .013 * (rng.random() * 2 - 1)
    outdoor = t <= beats[1] or t >= beats[4]
    air = (.075 if outdoor else .018) * filtered * (.65 + .35 * math.sin(1.2 * t)**2)
    cricket = .006 * math.sin(math.tau * 3231 * t) * max(0, math.sin(math.tau * 2.1 * t))**12 if outdoor else 0
    ambience[i] = air + cricket

for at in steps + contact:
    place(effects, at, .19,
          lambda t, span: .15 * math.exp(-29 * t) * math.sin(math.tau * (175 - 120 * t) * t) * min(1, t * 180))
for at, pitch in [(beats[1]+2.05,685), (beats[2]+2.44,524), (beats[3]+.12,395), (beats[4]+5.55,659)]:
    place(effects, at, .62, lambda t, span, frequency=pitch: pluck(t, span, frequency, .11))

for name, samples in (("music", music), ("effects", effects), ("ambience", ambience)):
    with wave.open(str(HERE / f"{name}.wav"), "wb") as target:
        target.setnchannels(1)
        target.setsampwidth(2)
        target.setframerate(RATE)
        target.writeframes(b"".join(struct.pack("<h", round(max(-1, min(32767 / 32768, x)) * 32768)) for x in samples))
