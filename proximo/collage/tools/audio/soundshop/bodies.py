"""Things that ring: sheets, cards, tables, floors, steel, glass. A body is a list of modes, each with a pitch, a strength and a ring time."""

from __future__ import annotations

import math
from typing import NamedTuple, Optional, Sequence

import numpy as np
from numba import njit
from scipy import signal as dsp

from .core import RATE, Sound, samples
from .curves import strike_shape


class Body(NamedTuple):
    hertz: np.ndarray
    level: np.ndarray
    ring: np.ndarray  # seconds to fall by 60 dB
    phase: np.ndarray


@njit(cache=True)
def _ring_out(count: int, hertz: np.ndarray, level: np.ndarray, ring: np.ndarray, phase: np.ndarray) -> np.ndarray:
    out = np.zeros(count)
    for i in range(len(hertz)):
        angle = 2.0 * math.pi * hertz[i] / RATE
        fall = math.exp(-6.9078 / (ring[i] * RATE))
        turn = 2.0 * math.cos(angle) * fall
        square = fall * fall
        before = level[i] * math.sin(phase[i] - angle) / fall
        now = level[i] * math.sin(phase[i])
        length = min(count, int(1.4 * ring[i] * RATE) + 1)
        for j in range(length):
            out[j] += now
            before, now = now, turn * now - square * before
    return out


def body(hertz: Sequence[float], level: Sequence[float], ring: Sequence[float], phase: Optional[Sequence[float]] = None) -> Body:
    pitch = np.asarray(hertz, dtype=float)
    keep = pitch < 0.46 * RATE
    turns = np.zeros(len(pitch)) if phase is None else np.asarray(phase, dtype=float)
    return Body(pitch[keep], np.asarray(level, dtype=float)[keep], np.asarray(ring, dtype=float)[keep], turns[keep])


def voice_of(thing: Body, seconds: float) -> Sound:
    """What a body says after one infinitely short tap."""
    return _ring_out(samples(seconds), thing.hertz, thing.level, thing.ring, thing.phase)


def strike(thing: Body, seconds: float, contact: float, roughness: float = 0.0, rng: Optional[np.random.Generator] = None) -> Sound:
    """
    Hit a body with something that stays in touch for `contact` seconds. Soft things touch longer, which keeps the high modes quiet.
    `roughness` mixes in the grain of two uneven surfaces meeting.
    """
    push = strike_shape(contact)
    if roughness > 0 and rng is not None:
        push = push * (1.0 + roughness * rng.standard_normal(len(push)))
    push = push / np.sum(np.abs(push))
    out = dsp.fftconvolve(voice_of(thing, seconds), push)[: samples(seconds)]
    edge = samples(seconds * 0.25)
    out[len(out) - edge :] *= 0.5 + 0.5 * np.cos(np.pi * np.linspace(0.0, 1.0, edge))
    return out


def excite(thing: Body, force: Sound, tail: float = 0.1) -> Sound:
    """Drive a body with any force, such as a rubbing or a tearing."""
    longest = float(np.max(thing.ring)) if len(thing.ring) else 0.01
    out = dsp.fftconvolve(force, voice_of(thing, min(longest, tail + 0.05)))[: len(force) + samples(tail)]
    edge = min(len(out), samples(tail * 0.4))
    out[len(out) - edge :] *= 0.5 + 0.5 * np.cos(np.pi * np.linspace(0.0, 1.0, edge))
    return out


def sheet(
    rng: np.random.Generator,
    low: float,
    high: float,
    many: int,
    ring_low: float,
    ring_high: float,
    tilt: float = 0.0,
    bumps: float = 5.0,
) -> Body:
    """
    A floppy sheet: modes so close together that it answers like a very short, slightly coloured burst. `tilt` in dB per octave,
    `bumps` in dB is how uneven the modes are, which is what makes one sheet differ from the next.
    """
    share = np.sort(rng.uniform(0.0, 1.0, many))
    hertz = low * (high / low) ** share
    octaves = np.log2(hertz / low)
    level = 10.0 ** ((tilt * octaves + rng.normal(0.0, bumps, many)) / 20.0)
    ring = ring_low * (ring_high / ring_low) ** share * rng.uniform(0.7, 1.4, many)
    return body(hertz, level / math.sqrt(many), ring, rng.uniform(0.0, 2.0 * math.pi, many))


def ring_modes(rod: float, radius: float, stiffness: float = 200e9, density: float = 7850.0, many: int = 14) -> np.ndarray:
    """Bending pitches of a round metal hoop, from its rod thickness and radius in metres. Real rims follow this closely."""
    inertia = math.pi * rod**4 / 64.0
    area = math.pi * rod**2 / 4.0
    base = math.sqrt(stiffness * inertia / (density * area)) / radius**2 / (2.0 * math.pi)
    turn = np.arange(2, 2 + many, dtype=float)
    return base * turn * (turn**2 - 1.0) / np.sqrt(turn**2 + 1.0)


def plate_modes(width: float, height: float, thickness: float, stiffness: float, density: float, highest: float) -> np.ndarray:
    """Bending pitches of a flat rectangular plate held at its edges."""
    bending = stiffness * thickness**3 / (12.0 * (1.0 - 0.09))
    base = math.pi / 2.0 * math.sqrt(bending / (density * thickness))
    across = np.arange(1, 60, dtype=float)
    grid = base * ((across[:, None] / width) ** 2 + (across[None, :] / height) ** 2)
    flat = np.sort(grid.ravel())
    return flat[flat < highest]
