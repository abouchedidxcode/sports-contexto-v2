"""Parts of a hit: the weight below, the air pushed out, the many small touches of two uneven things meeting, and the surface answering."""

from __future__ import annotations

import math

import numpy as np

from . import curves
from .bodies import Body, body, excite, sheet
from .core import RATE, Sound, between, samples
from .filters import BAND, sweep, warm
from .grains import snaps


def weight(hertz: float, seconds: float, drop: float = 1.9, slide: float = 0.012, drive: float = 1.6) -> Sound:
    """
    The low push of something heavy arriving. The pitch falls as the surface gives way. `drive` bends the wave a little so its overtones
    carry the weight on speakers too small for the bottom.
    """
    time = np.arange(samples(seconds)) / RATE
    pitch = hertz * (1.0 + (drop - 1.0) * np.exp(-time / slide))
    rise = 1.0 - np.exp(-time / 0.0011)
    wave = np.sin(2.0 * np.pi * np.cumsum(pitch) / RATE) * rise * np.exp(-6.9078 * time / seconds * 0.75)
    return warm(wave, drive, 0.18) * curves.decay(len(time), seconds * 1.6)


def air(rng: np.random.Generator, seconds: float, middle: float, rise: float = 0.0015, width: float = 0.7) -> Sound:
    """Air squeezed out from under something flat. The gap closes, so the rush gets higher and stops dead."""
    count = samples(seconds * 3.0)
    time = np.arange(count) / RATE
    push = (1.0 - np.exp(-time / rise)) * np.exp(-time / (seconds * 0.33))
    pitch = middle * (0.75 + 0.6 * np.exp(-time / (seconds * 0.4)))
    return sweep(rng.standard_normal(count) * push, pitch, width, BAND)


def touches(rng: np.random.Generator, spread: float, many: float, pitch: float, hard: float = 0.8, tail: float = 1.8) -> Sound:
    """A flat thing never lands flat: corners and edges arrive one after another inside `spread` seconds."""
    count = samples(spread * 5.0)
    time = np.arange(count) / RATE
    fall = np.exp(-time / spread)
    return snaps(rng, many / spread * fall, 0.25 + 0.75 * fall, pitch * (0.7 + 0.5 * fall), count, spread=0.9, cycles=0.9, tail=tail, largest=9.0, edge=hard)


def table(rng: np.random.Generator, size: float = 1.0) -> Body:
    """
    A wooden desk or a stage floor. `size` above 1 is bigger, lower and longer. Its pitches stand close together from the start, which is
    what makes wood say "thud" and not a note.
    """
    pitches = [68.0]
    while pitches[-1] < 3400.0:
        pitches.append(pitches[-1] * (1.0 + between(rng, 0.055, 0.15)))
    hertz = np.array(pitches) / size**0.8
    known, level_at = [50, 90, 150, 230, 420, 700, 1200, 2200, 3600], [-14, -6, -1, 0, -2, -7, -12, -18, -24]
    levels = 10.0 ** ((np.interp(np.log2(hertz * size**0.8), np.log2(known), level_at) + rng.normal(0.0, 3.0, len(hertz))) / 20.0)
    rings = 0.21 * (np.maximum(hertz * size**0.8, 110.0) / 110.0) ** -0.62 * size**0.5 * rng.uniform(0.75, 1.25, len(hertz))
    return body(hertz, levels, rings, rng.uniform(-0.6, 0.6, len(hertz)) + math.pi * rng.integers(0, 2, len(hertz)))


def card(rng: np.random.Generator, stiff: float = 1.0) -> Body:
    """A cut-out of thick card."""
    return sheet(rng, 210.0 * stiff, 9500.0, 220, 0.034, 0.0045, -0.6, 5.0)


def steel(rng: np.random.Generator, low: float, high: float, ring: float, bumps: float = 7.0) -> Body:
    """Small metal parts held in a hand or bolted to other parts: a cloud of close, quickly dying pitches, never a clean note."""
    return sheet(rng, low, high, 260, ring, ring * 0.35, 1.0, bumps)


def answer(thing: Body, force: Sound, tail: float) -> Sound:
    """The surface under a hit, scaled so the force decides the shape and not the loudness."""
    out = excite(thing, force, tail)
    return out / (float(np.max(np.abs(out))) + 1e-9)


def level(sound: Sound) -> Sound:
    return sound / (float(np.max(np.abs(sound))) + 1e-9)
