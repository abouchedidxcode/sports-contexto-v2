"""
People. Every voice is a pair of vocal folds and a throat: pulses of air with small faults in them, shaped by a dozen resonances, the first
three of which move from vowel to vowel. A crowd is many of these with their own size, pitch, timing and distance, never one filtered noise.
"""

from __future__ import annotations

import math
from typing import Dict, NamedTuple, Sequence, Tuple

import numpy as np
from numba import njit

from . import curves
from .core import RATE, Sound, around, between, samples
from .filters import BAND, high_pass, sweep

VOWELS: Dict[str, Tuple[float, float, float]] = {
    "a": (760, 1180, 2520), "ae": (680, 1660, 2450), "e": (540, 1820, 2500), "i": (300, 2250, 2950), "o": (520, 900, 2450),
    "u": (330, 870, 2280), "uh": (640, 1200, 2420), "aw": (640, 980, 2480), "er": (490, 1350, 1750),
}
UPPER = (3450.0, 4400.0, 5450.0, 6500.0, 7550.0, 8650.0, 9800.0, 11_000.0, 12_300.0)
WIDTHS = (75.0, 95.0, 140.0, 220.0, 300.0, 420.0, 540.0, 660.0, 780.0, 900.0, 1050.0, 1200.0)


class Throat(NamedTuple):
    size: float  # 1 for a man, about 1.16 for a woman, 1.3 for a child
    pitch: float  # comfortable speaking pitch in hertz
    rough: float  # small faults from pulse to pulse
    breath: float  # air that leaks through


def somebody(rng: np.random.Generator) -> Throat:
    """Anybody in the stands."""
    kind = rng.uniform()
    if kind < 0.62:
        return Throat(around(rng, 1.0, 0.06), around(rng, 122.0, 0.16), between(rng, 0.008, 0.022), between(rng, 0.02, 0.07))
    if kind < 0.95:
        return Throat(around(rng, 1.16, 0.05), around(rng, 212.0, 0.13), between(rng, 0.006, 0.018), between(rng, 0.03, 0.10))
    return Throat(around(rng, 1.30, 0.06), around(rng, 275.0, 0.10), between(rng, 0.008, 0.02), between(rng, 0.03, 0.09))


@njit(cache=True)
def _folds(pitch: np.ndarray, faults: np.ndarray, rough: float, openness: float, growl: float) -> np.ndarray:
    """Pulses of air through the vocal folds. Each one is a little early or late and a little stronger or weaker than the last."""
    out = np.zeros(len(pitch))
    phase, number, lean, force = 0.0, 0, 1.0, 1.0
    for i in range(len(pitch)):
        phase += pitch[i] * lean / RATE
        if phase >= 1.0:
            phase -= 1.0
            number += 1
            spot = (number * 2) % (len(faults) - 1)
            lean = 1.0 + rough * faults[spot]
            force = 1.0 + 3.0 * rough * faults[spot + 1] - (growl if number % 2 else 0.0)
        if phase < openness:
            share = phase / openness
            out[i] = force * (2.0 * share - 3.0 * share * share)
    return out


@njit(cache=True)
def _throat(sound: np.ndarray, hertz: np.ndarray, width: np.ndarray, step: int) -> np.ndarray:
    """Resonances one after another. `hertz` holds one row a resonance and one column every `step` samples."""
    out = sound.copy()
    for row in range(hertz.shape[0]):
        one, two = 0.0, 0.0
        fall = math.exp(-math.pi * width[row] / RATE)
        back = -fall * fall
        for i in range(len(out)):
            spot = i / step
            left = min(int(spot), hertz.shape[1] - 2)
            middle = hertz[row, left] + (hertz[row, left + 1] - hertz[row, left]) * (spot - left)
            forward = 2.0 * fall * math.cos(2.0 * math.pi * middle / RATE)
            value = (1.0 - forward - back) * out[i] + forward * one + back * two
            two, one = one, value
            out[i] = value
    return out


def mouth(shape: "Sequence[Tuple[float, str]]", seconds: float, size: float, effort: float) -> np.ndarray:
    """Resonances over time from (seconds, vowel) marks. Shouting opens the jaw, which lifts the first one."""
    step_count = max(3, int(seconds * RATE / 64) + 2)
    times = np.arange(step_count) * 64.0 / RATE
    known = [at for at, _ in shape]
    rows = []
    for number in range(3):
        lift = 1.0 + 0.22 * effort if number == 0 else 1.0
        rows.append(np.interp(times, known, [VOWELS[vowel][number] * lift for _, vowel in shape]) * size)
    rows += [np.full(step_count, top * size) for top in UPPER]
    return np.array(rows)


def say(rng: np.random.Generator, who: Throat, shape: "Sequence[Tuple[float, str]]", pitch: Sound, loud: Sound, effort: float) -> Sound:
    """
    One voice. `pitch` in hertz and `loud` 0 to 1 are curves over the whole length, `effort` 0 is talk and 1 is a shout.
    """
    count = len(pitch)
    seconds = count / RATE
    drift = pitch * curves.wander(rng, count, 5.0, 0.985, 1.015)
    folds = _folds(drift, rng.standard_normal(4096), who.rough * (1.0 + effort), 0.66 - 0.18 * effort, 0.05 * effort * rng.uniform(0.0, 2.0))
    air = rng.standard_normal(count) * who.breath * (0.6 + 0.8 * np.abs(folds)) * (1.6 - 0.6 * effort)
    soft = math.exp(-2.0 * math.pi * (1100.0 + 3600.0 * effort) / RATE)
    source = np.zeros(count)
    _smooth(folds + air, soft, source)
    width = np.array(WIDTHS) * (1.0 + 0.45 * effort)
    hertz = np.minimum(mouth(shape, seconds, who.size, effort) * between(rng, 0.97, 1.03), 0.42 * RATE)
    out = _throat(source, hertz, width, 64) * loud
    return high_pass(np.diff(out, prepend=0.0), 90.0, 1)


@njit(cache=True)
def _smooth(sound: np.ndarray, keep: float, out: np.ndarray) -> None:
    held = 0.0
    for i in range(len(sound)):
        held = keep * held + (1.0 - keep) * sound[i]
        out[i] = held


def breathy_h(rng: np.random.Generator, seconds: float, size: float) -> Sound:
    """The puff of air before "hey" and "ha"."""
    count = samples(seconds)
    puff = rng.standard_normal(count) * np.sin(np.pi * np.linspace(0.0, 1.0, count)) ** 1.5
    return sweep(puff, 1500.0 * size, 0.7, BAND)


def one_clap(rng: np.random.Generator) -> Sound:
    """Two hands. Cupped ones sound lower and hollow, flat ones snap."""
    cupped = rng.uniform() < 0.45
    pitch = around(rng, 900.0, 0.3) if cupped else around(rng, 1900.0, 0.35)
    count = samples(0.05)
    time = np.arange(count) / RATE
    fall = between(rng, 0.0045, 0.009) if cupped else between(rng, 0.0025, 0.006)
    burst = rng.standard_normal(count) * (np.exp(-time / fall) + 0.55 * np.exp(-((time - between(rng, 0.006, 0.013)) ** 2) / 0.0000022))
    tone = sweep(burst, pitch, 2.4 if cupped else 1.3, BAND)
    return tone + 0.16 * burst


def finger_whistle(rng: np.random.Generator, seconds: float, base: float) -> Sound:
    """Somebody up in the stands who can do it with two fingers."""
    count = samples(seconds)
    arc = curves.path([(0, 0.74), (seconds * 0.22, 1.0), (seconds * 0.62, 1.03), (seconds, 0.72)], seconds) * curves.wander(rng, count, 12.0, 0.99, 1.01)
    turn = 2.0 * np.pi * np.cumsum(base * arc) / RATE
    loud = curves.swell(count, 0.05, max(0.0, seconds - 0.17), 0.12)
    return (np.sin(turn) + 0.12 * np.sin(2.0 * turn) + 0.10 * rng.standard_normal(count)) * loud
