"""A dusty kit: kick, snare, ghosts, hats, shaker, rim, crash. Built as skins, wires and plates, then put through the sampler."""

from __future__ import annotations

import numpy as np

from .. import curves
from ..bodies import excite, sheet
from ..contacts import air, answer, level, table, touches
from ..core import RATE, Sound, around, between, mix, samples, to_peak, trim_tail
from ..filters import BAND, HIGH, high_pass, low_pass, shape, sweep, warm
from ..rooms import in_room
from ..takes import recipe
from .dust import crush_bus, sampler


def skin(hertz: float, seconds: float, bend: float, slide: float, drive: float) -> Sound:
    """A drum head: it starts sharp because it is stretched, and settles."""
    time = np.arange(samples(seconds)) / RATE
    pitch = hertz * (1.0 + (bend - 1.0) * np.exp(-time / slide))
    wave = np.sin(2.0 * np.pi * np.cumsum(pitch) / RATE + 0.35) * np.exp(-6.9 * time / seconds)
    return warm(wave * (1.0 - np.exp(-time / 0.0006)), drive, 0.15)


def pressed(sound: Sound, floor: float = -46.0, tail: float = 0.02) -> Sound:
    return trim_tail(to_peak(high_pass(sampler(crush_bus(to_peak(sound))), 32.0), -1.0), floor, tail)


def dusted(sound: Sound, floor: float, tail: float) -> Sound:
    """Metal keeps its top. The machine only adds its grain."""
    return trim_tail(to_peak(sampler(to_peak(sound), 38_000.0, 12, 15_500.0), -1.0), floor, tail)


@recipe("band.kick", 3)
def kick(rng: np.random.Generator, take: int) -> Sound:
    """
    Short, round and knocking: the skin, the box around it, the beater, and a stack of magazines dropped on a desk. The box and the
    beater are what a phone plays.
    """
    deep, long = ((62.0, 0.27), (57.0, 0.33), (67.0, 0.21))[take % 3]
    parts = [
        (skin(deep, long, 3.1, 0.016, 2.6), 0.0, 1.0),
        (skin(deep * 2.1, 0.12, 2.0, 0.011, 1.8), 0.0, 0.62),
        (answer(table(rng, 0.9), curves.strike_shape(0.0030), 0.10), 0.0, 0.50),
        (answer(sheet(rng, 240.0, 4600.0, 80, 0.030, 0.006, -1.2, 4.0), touches(rng, 0.0010, 14.0, 2900.0, 0.85), 0.03), 0.0, 0.62),
        (level(air(rng, 0.016, 420.0, 0.0008, 0.6)), 0.0, 0.26),
    ]
    dry = mix(parts)
    return pressed(shape(in_room(dry, "studio", 0.16, 0.16), [(36, -4), (60, 0), (110, 3), (200, 2), (330, -2), (900, 1), (2800, 5), (6000, 1), (10_000, -5)]))


def wires(rng: np.random.Generator, seconds: float, bright: float) -> Sound:
    """The snares under the drum, rattling after the hit."""
    count = samples(seconds)
    time = np.arange(count) / RATE
    fall = np.exp(-time / (seconds * 0.20)) * (1.0 - np.exp(-time / 0.0012))
    buzz = rng.standard_normal(count) * (0.7 + 0.5 * np.abs(np.sin(2.0 * np.pi * 196.0 * time)))
    return level(shape(buzz * fall, [(200, -16), (900, -5), (2400, 0), (5500, bright), (11_000, bright - 5)]))


@recipe("band.snare", 4)
def snare(rng: np.random.Generator, take: int) -> Sound:
    """Fat and cracked, off an old break. The slap of the paper game goes on top of it."""
    tune = around(rng, (192.0, 184.0, 203.0, 188.0)[take % 4], 0.01)
    parts = [
        (skin(tune, 0.17, 1.5, 0.010, 1.8), 0.0, 0.85),
        (skin(tune * 1.72, 0.10, 1.35, 0.008, 1.4), 0.0, 0.50),
        (wires(rng, between(rng, 0.24, 0.29), 1.0), 0.0006, 0.95),
        (answer(sheet(rng, 380.0, 7800.0, 110, 0.030, 0.008, -0.4, 5.0), touches(rng, 0.0009, 18.0, 4200.0, 0.9), 0.04), 0.0, 0.62),
        (level(air(rng, 0.018, 1500.0, 0.0005, 0.6)), 0.0, 0.35),
    ]
    return pressed(shape(in_room(mix(parts), "studio", 0.30, 0.24), [(90, -4), (200, 2), (700, -1), (2500, 1), (9000, 0), (14_000, -6)]), -44.0, 0.03)


@recipe("band.ghost", 4)
def ghost(rng: np.random.Generator, take: int) -> Sound:
    """The stick only just letting go."""
    parts = [
        (skin(around(rng, 205.0, 0.03), 0.08, 1.2, 0.006, 1.2), 0.0, 0.5),
        (wires(rng, between(rng, 0.10, 0.14), -2.0), 0.0004, 0.9),
        (level(touches(rng, 0.0008, 8.0, 3000.0, 0.6)), 0.0, 0.3),
    ]
    return pressed(shape(mix(parts), [(150, -3), (1500, 0), (7000, -3), (12_000, -9)]), -40.0, 0.015)


@recipe("band.rim", 2)
def rim(rng: np.random.Generator, take: int) -> Sound:
    """Stick across the rim: a dry wooden knock."""
    wood = sheet(rng, 430.0, 4200.0, 40, 0.045, 0.010, -2.0, 4.0)
    return pressed(in_room(mix([(answer(wood, curves.strike_shape(0.0006), 0.06), 0.0, 1.0), (level(touches(rng, 0.0006, 8.0, 3600.0, 0.9)), 0.0, 0.3)]), "studio", 0.2, 0.12), -42.0)


def plate(rng: np.random.Generator, seconds: float, low: float, fall: float) -> Sound:
    """Two bronze plates: hundreds of close, clashing pitches and the hiss of the edges."""
    count = samples(seconds)
    time = np.arange(count) / RATE
    metal = sheet(rng, low, 17_500.0, 420, fall * 1.1, fall * 0.55, 2.2, 5.0)
    ring = excite(metal, touches(rng, 0.0012, 20.0, 7000.0, 0.9), seconds)[:count]
    hiss = sweep(rng.standard_normal(count), 9800.0, 0.6, BAND) * np.exp(-6.9 * time / (fall * 0.9))
    out = np.zeros(count)
    out[: len(ring)] += level(ring)
    return high_pass(sweep(out + 0.55 * level(hiss), low, 0.8, HIGH), low * 0.8)


@recipe("band.hat", 5)
def hat(rng: np.random.Generator, take: int) -> Sound:
    long = (0.085, 0.066, 0.100, 0.058, 0.130)[take % 5]
    return dusted(plate(rng, long + 0.05, 5200.0, long), -40.0, 0.012)


@recipe("band.open", 2)
def open_hat(rng: np.random.Generator, take: int) -> Sound:
    return dusted(plate(rng, 0.46, 4300.0, (0.38, 0.28)[take % 2]), -38.0, 0.05)


@recipe("band.shaker", 4)
def shaker(rng: np.random.Generator, take: int) -> Sound:
    """Seeds in a paper cup."""
    long = between(rng, 0.055, 0.085)
    count = samples(long)
    throw = curves.path([(0, 0.0), (long * 0.6, 1.0), (long, 0.0)], long)
    seeds = sweep(touches_line(rng, throw, count), 6200.0, 0.8, BAND)
    return pressed(seeds, -36.0, 0.01)


def touches_line(rng: np.random.Generator, throw: Sound, count: int) -> Sound:
    out = np.zeros(count)
    for _ in range(90):
        at = int(rng.integers(0, max(1, count - 60)))
        out[at : at + 60] += rng.standard_normal(60) * np.exp(-np.arange(60) / 14.0) * throw[at]
    return out


@recipe("band.crash", 1)
def crash(rng: np.random.Generator, take: int) -> Sound:
    """For the bar the band lands on."""
    ring = plate(rng, 1.7, 420.0, 1.5)
    return trim_tail(to_peak(sampler(low_pass(in_room(ring, "studio", 0.2, 0.2), 9500.0))), -34.0, 0.4)


@recipe("band.conga", 3)
def conga(rng: np.random.Generator, take: int) -> Sound:
    """A cardboard box played with the fingers: high, low, muffled."""
    hertz, long = ((262.0, 0.20), (196.0, 0.26), (318.0, 0.09))[take % 3]
    parts = [
        (skin(hertz, long, 1.12, 0.012, 1.4), 0.0, 1.0),
        (skin(hertz * 1.56, long * 0.5, 1.08, 0.010, 1.2), 0.0, 0.30),
        (level(touches(rng, 0.0016, 16.0, 2400.0, 0.6)), 0.0, 0.30),
        (answer(table(rng, 0.45), curves.strike_shape(0.0026), 0.08), 0.0, 0.35),
    ]
    return pressed(in_room(mix(parts), "studio", 0.2, 0.14), -42.0)
