"""
Paper is thousands of tiny snaps. Each fibre that breaks, slips or springs back is one short damped ring with its own pitch, size and
moment. Sizes follow a power law, as measured in real fracture: many small ones, a few big ones, and big ones are lower.
"""

from __future__ import annotations

import math
from typing import Optional

import numpy as np
from numba import njit

from .core import RATE, Sound
from .filters import Curve, as_curve


@njit(cache=True)
def _scatter(out: np.ndarray, where: np.ndarray, size: np.ndarray, hertz: np.ndarray, ring: np.ndarray, phase: np.ndarray) -> None:
    count = len(out)
    for i in range(len(where)):
        start = int(math.ceil(where[i]))
        late = start - where[i]
        fall = math.exp(-1.0 / (ring[i] * RATE))
        loud = size[i] * math.exp(-late / (ring[i] * RATE))
        angle = 2.0 * math.pi * hertz[i] / RATE
        turn = phase[i] + angle * late
        length = min(count - start, int(7.0 * ring[i] * RATE) + 2)
        for j in range(length):
            out[start + j] += loud * math.sin(turn)
            loud *= fall
            turn += angle


def moments(rng: np.random.Generator, per_second: np.ndarray) -> np.ndarray:
    """When things happen, in samples, for a rate that changes over time."""
    total = np.cumsum(np.maximum(per_second, 0.0)) / RATE
    if len(total) == 0 or total[-1] <= 0:
        return np.zeros(0)
    many = int(rng.poisson(total[-1]))
    return np.interp(np.sort(rng.uniform(0.0, total[-1], many)), total, np.arange(len(total)))


def snaps(
    rng: np.random.Generator,
    per_second: Curve,
    loudness: Curve,
    pitch: Curve,
    count: Optional[int] = None,
    spread: float = 0.9,
    cycles: float = 1.1,
    tail: float = 1.9,
    largest: float = 25.0,
    lean: float = 0.35,
    edge: float = 0.6,
) -> Sound:
    """
    A cloud of fibre snaps.

    per_second, loudness, pitch: numbers or curves over the whole length.
    spread: how far single pitches stray, in octaves.  cycles: how long each one rings, in turns of its own pitch.
    tail: power law of sizes, smaller means wilder.  lean: how much lower the big ones are.  edge: 0 round, 1 a hard click.
    """
    if count is None:
        count = max(len(curve) for curve in (per_second, loudness, pitch) if not np.isscalar(curve))
    where = moments(rng, as_curve(per_second, count))
    many = len(where)
    out = np.zeros(count)
    if many == 0:
        return out
    size = np.minimum((1.0 - rng.uniform(0.0, 1.0, many)) ** (-1.0 / tail), largest)
    at = np.minimum(where.astype(np.int64), count - 1)
    hertz = as_curve(pitch, count)[at] * 2.0 ** (rng.normal(0.0, spread, many)) * size**-lean
    hertz = np.clip(hertz, 90.0, 0.44 * RATE)
    ring = np.clip(cycles / hertz * rng.uniform(0.6, 1.6, many), 0.00004, 0.02)
    phase = edge * rng.uniform(-0.5, 0.5, many) * math.pi + math.pi * rng.integers(0, 2, many)
    _scatter(out, where, size * as_curve(loudness, count)[at], hertz, ring, phase)
    return out


def single(hertz: float, ring: float, seconds: float, phase: float = 0.0) -> Sound:
    """One damped ring on its own."""
    out = np.zeros(max(1, int(seconds * RATE)))
    _scatter(out, np.zeros(1), np.ones(1), np.array([hertz]), np.array([ring]), np.array([phase]))
    return out
