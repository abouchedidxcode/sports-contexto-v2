"""Rooms worked out from mirror images of their walls, so close things sound close and an arena sounds large."""

from __future__ import annotations

import math
from functools import lru_cache
from typing import Tuple

import numpy as np
from scipy import signal as dsp

from .core import RATE, Sound, rng_for, samples
from .filters import band_pass, high_pass, low_pass

Point = Tuple[float, float, float]
AIR = 343.0


def _bands(sound: Sound) -> Tuple[Sound, Sound, Sound]:
    low = low_pass(low_pass(sound, 450.0), 450.0)
    high = high_pass(high_pass(sound, 3200.0), 3200.0)
    return low, sound - low - high, high


def echoes(size: Point, source: Point, ear: Point, bounce: Tuple[float, float, float], seconds: float, order: int) -> Tuple[np.ndarray, ...]:
    """Arrivals of every mirror image up to `order` bounces, one impulse response for lows, middles and highs. The direct sound is at 0."""
    direct = math.dist(source, ear)
    count = samples(seconds)
    out = [np.zeros(count + 2) for _ in bounce]
    span = range(-order, order + 1)
    for across in span:
        for along in span:
            for up in span:
                if abs(across) + abs(along) + abs(up) > order:
                    continue
                steps = (across, along, up)
                spot = [size[axis] * steps[axis] + (source[axis] if steps[axis] % 2 == 0 else size[axis] - source[axis]) for axis in range(3)]
                away = math.dist(spot, ear)
                late = (away - direct) / AIR * RATE
                if late >= count or late < 0:
                    continue
                hits = sum(abs(step) for step in steps)
                base = int(late)
                part = late - base
                for band, kept in enumerate(bounce):
                    level = direct / max(away, 1e-6) * kept**hits
                    out[band][base] += level * (1.0 - part)
                    out[band][base + 1] += level * part
    return tuple(part[:count] for part in out)


@lru_cache(maxsize=None)
def room(name: str) -> np.ndarray:
    """Impulse responses without the direct sound."""
    if name == "desk":
        parts = echoes((2.7, 3.4, 2.4), (1.3, 1.5, 0.82), (1.45, 1.75, 1.15), (0.80, 0.58, 0.36), 0.16, 9)
        tail_times, tail_level = (0.20, 0.16, 0.10), 0.045
    elif name == "studio":
        parts = echoes((4.4, 5.6, 2.9), (2.0, 2.2, 0.9), (2.5, 3.1, 1.4), (0.86, 0.70, 0.48), 0.30, 9)
        tail_times, tail_level = (0.36, 0.30, 0.18), 0.05
    elif name == "gym":
        parts = echoes((19.0, 31.0, 9.0), (9.0, 12.0, 0.4), (10.5, 16.0, 1.7), (0.93, 0.88, 0.70), 1.4, 5)
        tail_times, tail_level = (1.7, 1.45, 0.75), 0.10
    elif name == "arena":
        parts = echoes((60.0, 90.0, 26.0), (22.0, 30.0, 6.0), (30.0, 45.0, 2.0), (0.90, 0.84, 0.60), 2.2, 4)
        tail_times, tail_level = (2.3, 1.9, 0.85), 0.14
    else:
        raise KeyError(name)
    rng = rng_for("room", name)
    count = len(parts[0])
    out = np.zeros(count)
    for index, (part, last) in enumerate(zip(parts, tail_times)):
        early = part.copy()
        early[:3] = 0.0
        ramp = np.minimum(1.0, np.arange(count) / (0.04 * count))
        tail = rng.standard_normal(count) * np.exp(-6.9078 * np.arange(count) / (last * RATE)) * ramp * tail_level
        out += _bands(early + tail)[index]
    return out


def in_room(sound: Sound, name: str = "desk", wet: float = 1.0, tail: float = 0.2) -> Sound:
    """The sound as a microphone in that room gets it. The first arrival is untouched, so timing stays exact."""
    reply = room(name)[: samples(tail)]
    reply = reply * (0.5 + 0.5 * np.cos(np.pi * np.linspace(0.0, 1.0, len(reply)) ** 3))
    if len(reply) == 0:
        return sound.copy()
    answer = dsp.fftconvolve(sound, reply)
    return np.concatenate([sound, np.zeros(len(answer) - len(sound))]) + wet * answer


def far(sound: Sound, metres: float) -> Sound:
    """Air takes the top off over distance and leaves less of everything."""
    corner = max(1500.0, 21_000.0 * math.exp(-metres / 32.0))
    return low_pass(sound, corner, 1) / max(1.0, metres / 3.0)


def through_wall(sound: Sound, low: float, high: float) -> Sound:
    return band_pass(sound, low, high)
