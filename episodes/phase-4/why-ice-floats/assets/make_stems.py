"""Build the original music, demonstration effects and quiet courtyard ambience."""
import math
import random
import sys
import wave
from array import array
from pathlib import Path

RATE = 24000
SECONDS = 47
rng = random.Random(1773)
music = array("h")
effects = array("h")
ambient = array("h")
air = 0.0
splash = 79 / 30 + 0.7
tips = 505 / 30 + 3.6
notes = (220, 293.665, 329.628, 392, 329.628, 293.665, 261.626, 329.628)

def tone(frequency, time):
    return math.sin(math.tau * frequency * time)

def pluck(t, frequency, decay):
    return (
        min(1, t * 49)
        * math.exp(-decay * t)
        * (tone(frequency, t) + .24 * tone(2.004 * frequency, t))
    )

for i in range(SECONDS * RATE):
    t = i / RATE
    noise = rng.uniform(-1, 1)
    air = 0.993 * air + 0.007 * noise
    beat = int(t / .84)
    local = t % .84
    note = notes[beat % len(notes)]
    music.append(round(1330 * pluck(local, note, 4) + 280 * tone(110, t)))
    effect = 0.0
    onset = t - splash
    if 0 <= onset < .48:
        effect += 4800 * min(1, onset * 210) * math.exp(-onset * 13) * (
            .42 * noise + .43 * tone(392 - onset * 420, onset)
        )
    onset = t - tips
    if 0 <= onset < .24:
        effect += 2200 * pluck(onset, 550, 26)
    effects.append(round(effect))
    ambient.append(round(1600 * air + 55 * tone(44, t)))

for name, values in (("music", music), ("effects", effects), ("ambience", ambient)):
    if sys.byteorder == "big":
        values.byteswap()
    with wave.open(str(Path(__file__).with_name(name + ".wav")), "wb") as output:
        output.setparams((1, 2, RATE, len(values), "NONE", "uncompressed"))
        output.writeframes(values.tobytes())
