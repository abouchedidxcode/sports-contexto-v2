"""
A strip of tape or paper being pulled free behaves like a string that keeps getting longer, so its ring slides down as it grows. This is
the falling "zzzip" inside every tape pull and long tear, and it is the detail noise alone never has.
"""

from __future__ import annotations

import math

import numpy as np
from numba import njit

from .core import RATE, Sound
from .filters import Curve, as_curve

SPEED = 340.0


@njit(cache=True)
def _travel(sound: np.ndarray, delay: np.ndarray, keep: np.ndarray, soften: float) -> np.ndarray:
    size = int(delay.max()) + 8
    line = np.zeros(size)
    out = np.empty_like(sound)
    held = 0.0
    for i in range(len(sound)):
        back = i - delay[i]
        base = math.floor(back)
        part = back - base
        one = int(base) % size
        early, late = line[one - 1], line[one]
        after, last = line[(one + 1) % size], line[(one + 2) % size]
        value = late + 0.5 * part * (after - early + part * (2 * early - 5 * late + 4 * after - last + part * (3 * (late - after) + last - early)))
        if back < 1:
            value = 0.0
        held += (1.0 - soften) * (value - held)
        now = sound[i] - keep[i] * held
        line[i % size] = now
        out[i] = now
    return out


def free_strip(sound: Sound, metres: Curve, keep: Curve = 0.6, soften: float = 0.35, speed: float = SPEED) -> Sound:
    """Let `sound` run along a strip whose free length changes over time and come back upside down from the loose end."""
    length = np.maximum(as_curve(metres, len(sound)), 0.004)
    delay = np.maximum(2.0 * length / speed * RATE, 3.0)
    return _travel(np.asarray(sound, dtype=np.float64), delay, as_curve(keep, len(sound)), soften)
