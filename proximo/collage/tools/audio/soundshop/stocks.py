"""
Kinds of paper and how each comes apart. The numbers were found by searching thousands of settings against public-domain recordings of
real paper, then rounded. The recordings themselves are never part of a sound.
"""

from __future__ import annotations

from typing import NamedTuple

import numpy as np

from . import curves
from .bodies import excite, sheet
from .core import Sound
from .filters import BAND, sweep
from .grains import snaps
from .strips import free_strip


class Stock(NamedTuple):
    pitch: float  # where single fibres ring, in hertz
    rate: float  # fibres a second at full speed
    spread: float  # how far fibres differ, in octaves
    cycles: float  # turns a fibre rings
    tail: float  # power law of sizes, smaller is wilder
    largest: float  # biggest fibre against the smallest
    lean: float  # how much lower big fibres are
    edge: float  # hardness of each snap
    gust: float  # unevenness per octave of time, dB
    slowest: float  # slowest unevenness, times a second
    low: float  # lowest pitch the sheet itself answers
    ring_low: float  # seconds the sheet rings, low end
    ring_high: float  # and high end
    tilt: float  # brightness of the sheet, dB per octave
    bumps: float  # how uneven the sheet's modes are, dB
    keep: float  # how much runs back along the free strip
    soften: float  # how fast the strip loses its top
    dry: float
    body: float
    strip: float
    flap: float


MAGAZINE = Stock(7600, 11_000, 0.65, 0.92, 1.45, 22, 0.09, 0.6, 1.75, 7, 440, 0.0075, 0.0028, 1.7, 5.3, 0.54, 0.34, 1.0, 0.24, 0.85, 0.20)
BLACK_SHEET = Stock(11_000, 13_400, 0.72, 1.65, 2.6, 24, 0.05, 0.3, 1.3, 5.7, 680, 0.0055, 0.0075, -1.0, 7.6, 0.63, 0.42, 0.9, 0.55, 1.4, 0.60)
CARD = Stock(5200, 9000, 0.95, 1.2, 1.7, 14, 0.25, 0.7, 2.4, 9, 320, 0.022, 0.005, 0.6, 6.0, 0.45, 0.45, 0.7, 0.7, 0.5, 0.35)
TAPE = Stock(13_900, 15_500, 0.65, 0.80, 2.3, 16, 0.10, 0.85, 2.35, 18, 1450, 0.0146, 0.0045, 1.0, 4.8, 0.73, 0.60, 0.1, 0.4, 0.7, 0.05)


def part(rng: np.random.Generator, speed: Sound, stock: Stock, length: float, coarse: float = 1.0) -> Sound:
    """
    Pull a sheet or a tape apart at a given speed (0 to 1 over time). `length` is how long the free strip gets in metres, `coarse` above 1
    means fewer, bigger fibres.
    """
    count = len(speed)
    uneven = curves.gusts(rng, count, stock.gust, stock.slowest, 700.0)
    force = np.maximum(speed, 0.0) ** 0.7 * uneven
    pitch = stock.pitch * (0.7 + 0.4 * speed) * curves.wander(rng, count, 9.0, 0.8, 1.25)
    rate = stock.rate * coarse**-0.5 * speed * uneven**0.5
    breaks = snaps(rng, rate, force, pitch, count, stock.spread, stock.cycles, stock.tail, stock.largest, stock.lean, stock.edge)
    hold = np.linspace(0.0, 1.0, count)
    first = sheet(rng, stock.low, 15_000.0, 320, stock.ring_low, stock.ring_high, stock.tilt, stock.bumps)
    second = sheet(rng, stock.low * 1.3, 16_000.0, 320, stock.ring_low * 0.75, stock.ring_high * 0.9, stock.tilt, stock.bumps)
    ringing = excite(first, breaks * np.cos(hold * np.pi / 2))[:count] + excite(second, breaks * np.sin(hold * np.pi / 2))[:count]
    free = 0.012 + length * np.cumsum(speed) / max(float(np.sum(speed)), 1e-9)
    strip = free_strip(breaks, free, stock.keep, stock.soften)
    air = rng.standard_normal(count) * curves.gusts(rng, count, 3.0, 6.0, 60.0) * speed
    flap = sweep(air, 170.0 * curves.wander(rng, count, 12.0, 0.6, 1.6), 0.9, BAND)
    layers = [(breaks, stock.dry), (ringing, stock.body), (strip, stock.strip), (flap, stock.flap)]
    return np.sum([layer * level / (float(np.std(layer)) + 1e-9) for layer, level in layers], axis=0)


def loosen(rng: np.random.Generator, count: int, per_second: float, pitch: float = 2600.0) -> Sound:
    """The few crackles of a sheet that has just been let go, dying away."""
    fading = np.exp(-np.linspace(0.0, 4.5, count))
    ticks = snaps(rng, per_second * fading, fading**1.5, pitch, count, spread=0.8, cycles=1.4, tail=1.3)
    return excite(sheet(rng, 260.0, 8000.0, 160, 0.026, 0.006, 0.0, 5.0), ticks)[:count]
