"""Sample rate, repeatable randomness, levels, fades and placing one sound inside another."""

from __future__ import annotations

import zlib
from typing import Iterable, Optional, Tuple

import numpy as np

RATE = 48_000
Sound = np.ndarray


def rng_for(*names: object) -> np.random.Generator:
    """The same names always give the same randomness, on every run."""
    key = "/".join(str(name) for name in names)
    return np.random.Generator(np.random.PCG64(zlib.crc32(key.encode("utf-8"))))


def samples(seconds: float) -> int:
    return max(0, int(round(seconds * RATE)))


def silence(seconds: float) -> Sound:
    return np.zeros(samples(seconds))


def timeline(count: int) -> Sound:
    return np.arange(count) / RATE


def gain(decibels: float) -> float:
    return float(10.0 ** (decibels / 20.0))


def decibels(ratio: float) -> float:
    return float(20.0 * np.log10(max(ratio, 1e-12)))


def peak_of(sound: Sound) -> float:
    return float(np.max(np.abs(sound))) if len(sound) else 0.0


def to_peak(sound: Sound, level: float = 0.0) -> Sound:
    """Scale so the loudest sample sits at `level` dB."""
    top = peak_of(sound)
    return sound * (gain(level) / top) if top > 0 else sound


def to_power(sound: Sound, level: float, window: float = 0.05) -> Sound:
    """Scale so the loudest `window` seconds sit at `level` dB of average power."""
    size = max(1, min(samples(window), len(sound)))
    running = np.convolve(sound**2, np.ones(size) / size, mode="valid")
    top = float(np.sqrt(running.max())) if len(running) else 0.0
    return sound * (gain(level) / top) if top > 0 else sound


def pad_to(sound: Sound, count: int) -> Sound:
    if len(sound) >= count:
        return sound[:count]
    return np.concatenate([sound, np.zeros(count - len(sound))])


def place(canvas: Sound, sound: Sound, at: float, level: float = 1.0) -> Sound:
    """Add `sound` into `canvas` at `at` seconds, growing the canvas when it does not fit."""
    start = max(0, samples(at))
    end = start + len(sound)
    if end > len(canvas):
        canvas = pad_to(canvas, end)
    canvas[start:end] += sound * level
    return canvas


def mix(parts: Iterable[Tuple[Sound, float, float]], seconds: Optional[float] = None) -> Sound:
    """Parts are (sound, start in seconds, gain)."""
    canvas = np.zeros(0 if seconds is None else samples(seconds))
    for sound, at, level in parts:
        canvas = place(canvas, sound, at, level)
    return canvas


def fade(sound: Sound, head: float = 0.0, tail: float = 0.0) -> Sound:
    """Raised-cosine fades. Used on every edge so nothing ever clicks."""
    out = sound.copy()
    head_size = min(samples(head), len(out))
    tail_size = min(samples(tail), len(out))
    if head_size:
        out[:head_size] *= 0.5 - 0.5 * np.cos(np.pi * np.arange(head_size) / head_size)
    if tail_size:
        out[-tail_size:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(1, tail_size + 1) / tail_size)
    return out


def trim_tail(sound: Sound, floor: float = -62.0, tail: float = 0.02) -> Sound:
    """Cut the end once everything after it is below `floor` dB of the peak, with a soft edge."""
    top = peak_of(sound)
    if top == 0:
        return sound
    loud = np.nonzero(np.abs(sound) > top * gain(floor))[0]
    end = min(len(sound), int(loud[-1]) + samples(tail))
    return fade(sound[:end], 0.0, tail)


def between(rng: np.random.Generator, low: float, high: float) -> float:
    return float(rng.uniform(low, high))


def around(rng: np.random.Generator, middle: float, share: float) -> float:
    """A value near `middle`, spread evenly in ratio."""
    return float(middle * (1.0 + share) ** rng.uniform(-1.0, 1.0))
