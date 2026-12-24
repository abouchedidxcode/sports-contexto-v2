"""The sampler and the record: what makes a clean instrument sound like it was lifted off an old pressing."""

from __future__ import annotations

import numpy as np
from scipy import signal as dsp

from .. import curves
from ..core import RATE, Sound, peak_of, to_peak
from ..filters import high_pass, low_pass, warm


def sampler(sound: Sound, rate: float = 26_040.0, bits: int = 12, top: float = 10_500.0) -> Sound:
    """Held steps at an old machine's rate, twelve bits deep. Drums get their grain from this."""
    clean = low_pass(to_peak(sound), min(top, rate * 0.46), 3)
    where = np.floor(np.arange(len(sound)) * rate / RATE) * RATE / rate
    held = np.interp(where, np.arange(len(sound)), clean)
    steps = 2.0 ** (bits - 1)
    bent = np.sign(held) * np.abs(held) ** 0.8
    rough = np.round(bent * steps) / steps
    back = np.sign(rough) * np.abs(rough) ** 1.25
    return low_pass(back, top, 3) * peak_of(sound)


def record(rng: np.random.Generator, sound: Sound, wobble: float = 4.0, low: float = 70.0, high: float = 7000.0, drive: float = 1.4) -> Sound:
    """A worn pressing: pitch that breathes a few cents, no extreme lows or highs, a warm squeeze."""
    count = len(sound)
    drift = curves.wander(rng, count, 1.6, -1.0, 1.0) * wobble + curves.wander(rng, count, 7.0, -1.0, 1.0) * wobble * 0.3
    speed = 2.0 ** (drift / 1200.0)
    where = np.cumsum(speed) - speed[0]
    moved = np.interp(where, np.arange(count), sound)
    out = high_pass(low_pass(moved, high, 2), low, 2)
    top = peak_of(out) + 1e-9
    return warm(out / top, drive, 0.10) * top


def crush_bus(sound: Sound, threshold: float = 0.35, ratio: float = 3.0) -> Sound:
    """The whole kit leaning into one compressor."""
    loud = np.maximum(dsp.lfilter([0.002], [1.0, -0.998], np.abs(sound)), 1e-6)
    over = np.maximum(loud / threshold, 1.0)
    return sound * over ** (1.0 / ratio - 1.0)
