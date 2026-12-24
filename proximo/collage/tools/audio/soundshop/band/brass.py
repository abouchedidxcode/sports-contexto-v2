"""Three horns standing close together, and the turntable next to them."""

from __future__ import annotations

from typing import NamedTuple

import numpy as np

from .. import curves
from ..core import RATE, Sound, between, mix, place, samples, to_peak, trim_tail
from ..filters import BAND, high_pass, low_pass, shape, sweep, warm
from ..grains import snaps
from ..rooms import in_room
from ..takes import recipe
from .dust import record, sampler
from .strings import pitch_of

HORNS = (55, 59, 62, 65, 69, 73)


class Blow(NamedTuple):
    """Three brass players, as numbers."""

    bright: float
    """How much faster the overtones grow than the note when the air gets stronger. This is what makes brass bark."""
    tilt: float
    rise: float
    settle: float
    """How far the tone sinks after the first push."""
    scoop: float
    """Half tones below the note where it starts."""
    lips: float
    bell: float
    """dB at 1300 Hz, where a bell speaks."""
    top: float
    """dB at 5 kHz."""
    apart: float
    """How far the three are from each other, in hundredths of a half tone."""
    drive: float


BLOW = Blow(0.186, 0.01, 0.040, 0.834, 0.33, 0.17, 7.8, -20.0, 1.7, 2.0)


def player(rng: np.random.Generator, hertz: float, loud: Sound, set_up: Blow, bright: float) -> Sound:
    count = len(loud)
    time = np.arange(count) / RATE
    slide = -set_up.scoop * between(rng, 0.5, 1.4) * np.exp(-time / 0.022) + 0.05 * np.sin(2.0 * np.pi * (5.1 + rng.uniform(-0.3, 0.3)) * time) * np.clip(time / 0.35, 0.0, 1.0)
    pitch = hertz * 2.0 ** ((slide + rng.normal(0.0, set_up.apart / 100.0)) / 12.0) * curves.wander(rng, count, 11.0, 0.9975, 1.0025)
    turn = 2.0 * np.pi * np.cumsum(pitch) / RATE
    out = np.zeros(count)
    for number in range(1, 30):
        if hertz * number > 9500.0:
            break
        out += np.sin(turn * number + 0.4 * number) * loud ** (0.75 + number * bright) / number**set_up.tilt
    lips = sweep(rng.standard_normal(count), 2100.0, 0.8, BAND) * loud**1.5 * set_up.lips
    return out + lips


def section(rng: np.random.Generator, note: int, seconds: float, fall: float, set_up: Blow = BLOW) -> Sound:
    """Tenor, alto and trumpet on one note, none of them exactly together. The louder the air, the more overtones."""
    count = samples(seconds + 0.08)
    out = np.zeros(count + samples(0.05))
    for bright, low, middle, share in ((1.25, 650.0, 0.8, 0.9), (1.0, 900.0, 1.0, 0.8), (0.75, 1200.0, 1.5, 0.75)):
        rise = set_up.rise * between(rng, 0.7, 1.4)
        loud = curves.path([(0, 0.0), (rise, 1.0), (rise + 0.06, set_up.settle + 0.04), (seconds - fall, set_up.settle), (seconds, 0.0), (seconds + 0.08, 0.0)], seconds + 0.08)[:count]
        tone = [(200, -3), (300, 0), (low, set_up.bell * 0.8), (1300 * middle, set_up.bell), (2600 * middle, 0), (5000, set_up.top), (10_000, set_up.top - 14.0)]
        out = place(out, shape(player(rng, pitch_of(note), loud, set_up, set_up.bright * bright), tone), between(rng, 0.0, 0.013), share)
    return out


@recipe("band.horns", notes=HORNS)
def horns(rng: np.random.Generator, take: int) -> Sound:
    """A short stab, off a record like everything else in this band."""
    return pressed_horns(rng, section(rng, HORNS[take], 0.46, 0.20), BLOW.drive)


def pressed_horns(rng: np.random.Generator, raw: Sound, drive: float) -> Sound:
    played = in_room(to_peak(raw), "studio", 0.28, 0.25)
    worn = record(rng, warm(played * drive, 1.0, 0.12), 3.0, 110.0, 6500.0, 1.3)
    return trim_tail(to_peak(sampler(worn, 30_000.0, 12, 8500.0), -1.0), -40.0, 0.05)


def hand(points: "list[tuple[float, float]]", source: Sound, seconds: float) -> Sound:
    """A hand on a record: `points` are (seconds, place in the source in seconds). The sound is wherever the needle is."""
    where = curves.path(points, seconds) * RATE
    return np.interp(where, np.arange(len(source)), source, 0.0, 0.0)


@recipe("band.scratch", 5)
def scratch(rng: np.random.Generator, take: int) -> Sound:
    """A horn stab under the needle, pushed and pulled, with the fader chopping it: wicka, zip, chirp."""
    stab = to_peak(section(rng, 62, 0.40, 0.12))
    moves = (
        [(0, 0.0), (0.07, 0.16), (0.15, 0.02), (0.22, 0.17), (0.31, 0.03)],
        [(0, 0.20), (0.10, 0.0), (0.19, 0.24)],
        [(0, 0.0), (0.05, 0.13), (0.10, 0.02), (0.15, 0.14), (0.20, 0.03), (0.33, 0.26)],
        [(0, 0.26), (0.24, 0.0)],
        [(0, 0.0), (0.045, 0.11), (0.09, 0.0)],
    )[take % 5]
    long = moves[-1][0]
    count = samples(long)
    pushed = hand(moves, stab, long)
    speed = np.abs(np.gradient(curves.path(moves, long))) * RATE
    cuts = curves.wander(rng, count, 18.0, 0.55, 1.0) * np.clip(speed / 0.6, 0.0, 1.0)
    dirt = sweep(rng.standard_normal(count), 1200.0 + 900.0 * np.clip(speed, 0.0, 4.0), 0.9, BAND) * np.clip(speed, 0.0, 4.0) * 0.06
    out = warm((pushed + dirt) * cuts * 1.8, 1.0, 0.1) * curves.swell(count, 0.002, long - 0.014, 0.012)
    return trim_tail(to_peak(sampler(high_pass(low_pass(out, 7500.0), 180.0)), -1.0), -40.0, 0.01)


@recipe("band.crackle", 1)
def crackle(rng: np.random.Generator, take: int) -> Sound:
    """Dust in the groove, quiet enough that you only miss it when it stops. It loops."""
    seconds, seam = 5.0, 0.3
    count = samples(seconds + seam)
    ticks = snaps(rng, 17.0, 1.0, 2600.0, count, 0.9, 0.8, 1.5, 9.0, 0.3, 0.9)
    fine = snaps(rng, 260.0, 0.10, 4200.0, count, 0.7, 0.8, 2.4, 6.0, 0.2, 0.8)
    hiss = sweep(rng.standard_normal(count), 3200.0, 0.4, BAND) * 0.018
    out = low_pass(ticks + fine + hiss, 7000.0)
    size = samples(seam)
    loop = out[: samples(seconds)].copy()
    ramp = np.sin(0.5 * np.pi * np.arange(size) / size)
    loop[:size] = loop[:size] * ramp + out[samples(seconds) :][:size] * ramp[::-1]
    return to_peak(np.clip(loop, -4.0, 4.0), -3.0)


@recipe("band.riser", 1)
def riser(rng: np.random.Generator, take: int) -> Sound:
    """A sheet pulled slowly out from under a needle: the breath before the bar that counts."""
    long = 1.1
    count = samples(long)
    share = np.linspace(0.0, 1.0, count)
    air = sweep(rng.standard_normal(count), 500.0 * 9.0**share, 1.1, BAND) * share**2.2
    ticks = snaps(rng, 60.0 + 900.0 * share**2, share**1.6, 2500.0 + 3000.0 * share, count, 0.6, 1.0, 2.0, 8.0, 0.1, 0.8)
    out = mix([(air, 0.0, 1.0), (ticks, 0.0, 0.12)])
    return to_peak(sampler(out * curves.swell(count, 0.02, long - 0.035, 0.015)), -1.0)
