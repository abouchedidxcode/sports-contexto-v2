"""How hands, sheets and balls move over time. Sound follows motion, so every texture starts from one of these."""

from __future__ import annotations

from typing import Sequence, Tuple

import numpy as np
from scipy.interpolate import PchipInterpolator

from .core import RATE, Sound, samples


def path(points: Sequence[Tuple[float, float]], seconds: float) -> Sound:
    """A smooth line through (seconds, value) points that never overshoots them."""
    count = samples(seconds)
    known = np.array([point[0] for point in points], dtype=float)
    values = np.array([point[1] for point in points], dtype=float)
    times = np.clip(np.arange(count) / RATE, known[0], known[-1])
    return PchipInterpolator(known, values)(times)


def reach(seconds: float, lean: float = 1.0) -> Sound:
    """Speed of a hand going from rest to rest, 0 to 1 at its fastest. `lean` above 1 puts the top speed later."""
    share = np.linspace(0.0, 1.0, max(2, samples(seconds))) ** lean
    return (share * (1.0 - share) * 4.0) ** 2


def wander(rng: np.random.Generator, count: int, per_second: float, low: float = -1.0, high: float = 1.0) -> Sound:
    """A slow random line with about `per_second` turns a second."""
    knots = max(4, int(count / RATE * per_second) + 4)
    values = rng.uniform(low, high, knots)
    offset = rng.uniform(0.0, 1.0)
    where = np.linspace(offset, knots - 2 + offset, count)
    return PchipInterpolator(np.arange(knots), values)(where)


def gusts(rng: np.random.Generator, count: int, spread: float, slowest: float = 3.0, fastest: float = 400.0) -> Sound:
    """
    Uneven strength at every time scale at once, average 1. Tearing, friction and crumpling are never steady: they come in bursts
    inside bursts. `spread` is in dB, the depth of each octave of unevenness.
    """
    total = np.zeros(count)
    rate = slowest
    while rate < fastest:
        total += wander(rng, count, rate) * spread
        rate *= 2.0
    power = 10.0 ** (total / 20.0)
    return power / np.mean(power)


def strike_shape(seconds: float) -> Sound:
    """The push of one thing hitting another: a single smooth bump as long as they touch."""
    count = max(3, samples(seconds))
    return np.maximum(np.sin(np.pi * np.arange(count) / (count - 1)), 0.0) ** 1.5


def decay(count: int, seconds: float) -> Sound:
    """Falls by 60 dB in `seconds`."""
    return np.exp(-6.9078 * np.arange(count) / (seconds * RATE))


def swell(count: int, rise: float, hold: float, fall: float) -> Sound:
    """Attack, level, release in seconds, with curved ends."""
    curve = np.zeros(count)
    up, stay, down = samples(rise), samples(hold), samples(fall)
    line = np.concatenate([np.sin(0.5 * np.pi * np.linspace(0, 1, max(up, 1))) ** 2, np.ones(stay), np.cos(0.5 * np.pi * np.linspace(0, 1, max(down, 1))) ** 2])
    size = min(count, len(line))
    curve[:size] = line[:size]
    return curve
