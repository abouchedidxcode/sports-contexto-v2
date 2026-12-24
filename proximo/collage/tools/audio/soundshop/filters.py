"""Filters. The ones that move are written sample by sample, the still ones use scipy."""

from __future__ import annotations

import math
from typing import Union

import numpy as np
from numba import njit
from scipy import signal as dsp

from .core import RATE, Sound

LOW, BAND, HIGH = 0, 1, 2
Curve = Union[float, np.ndarray]


@njit(cache=True)
def _state_variable(sound: np.ndarray, cutoff: np.ndarray, sharpness: np.ndarray, kind: int) -> np.ndarray:
    out = np.empty_like(sound)
    first, second = 0.0, 0.0
    for i in range(len(sound)):
        warped = math.tan(math.pi * min(max(cutoff[i], 5.0), 0.47 * RATE) / RATE)
        damping = 1.0 / sharpness[i]
        scale = 1.0 / (1.0 + warped * (warped + damping))
        push = sound[i] - second
        band = scale * first + warped * scale * push
        low = second + warped * scale * first + warped * warped * scale * push
        first, second = 2.0 * band - first, 2.0 * low - second
        if kind == LOW:
            out[i] = low
        elif kind == BAND:
            out[i] = damping * band
        else:
            out[i] = sound[i] - damping * band - low
    return out


def as_curve(value: Curve, count: int) -> np.ndarray:
    if np.isscalar(value):
        return np.full(count, float(value))
    curve = np.asarray(value, dtype=np.float64)
    if len(curve) == count:
        return curve
    return np.interp(np.linspace(0.0, 1.0, count), np.linspace(0.0, 1.0, len(curve)), curve)


def sweep(sound: Sound, cutoff: Curve, sharpness: Curve = 0.707, kind: int = BAND) -> Sound:
    """A filter whose cutoff and sharpness may change on every sample. The band kind has unit gain at its centre."""
    count = len(sound)
    return _state_variable(np.asarray(sound, dtype=np.float64), as_curve(cutoff, count), as_curve(sharpness, count), kind)


def low_pass(sound: Sound, hertz: float, order: int = 2) -> Sound:
    return dsp.sosfilt(dsp.butter(order, min(hertz, 0.48 * RATE), "low", fs=RATE, output="sos"), sound)


def high_pass(sound: Sound, hertz: float, order: int = 2) -> Sound:
    return dsp.sosfilt(dsp.butter(order, hertz, "high", fs=RATE, output="sos"), sound)


def band_pass(sound: Sound, low: float, high: float, order: int = 2) -> Sound:
    return dsp.sosfilt(dsp.butter(order, [low, min(high, 0.48 * RATE)], "band", fs=RATE, output="sos"), sound)


def _biquad(sound: Sound, top: tuple, bottom: tuple) -> Sound:
    return dsp.lfilter(np.array(top) / bottom[0], np.array(bottom) / bottom[0], sound)


def bell(sound: Sound, hertz: float, decibels: float, sharpness: float = 1.0) -> Sound:
    """Lift or cut one region."""
    amount = 10.0 ** (decibels / 40.0)
    angle = 2.0 * math.pi * hertz / RATE
    width = math.sin(angle) / (2.0 * sharpness)
    turn = -2.0 * math.cos(angle)
    return _biquad(sound, (1 + width * amount, turn, 1 - width * amount), (1 + width / amount, turn, 1 - width / amount))


def shelf(sound: Sound, hertz: float, decibels: float, high: bool = True) -> Sound:
    """Lift or cut everything above (or below) a corner."""
    amount = 10.0 ** (decibels / 40.0)
    angle = 2.0 * math.pi * hertz / RATE
    cosine = math.cos(angle)
    slope = math.sin(angle) / 2.0 * math.sqrt(2.0) * 2.0 * math.sqrt(amount)
    side = 1.0 if high else -1.0
    top = (
        amount * ((amount + 1) + side * (amount - 1) * cosine + slope),
        -2 * side * amount * ((amount - 1) + side * (amount + 1) * cosine),
        amount * ((amount + 1) + side * (amount - 1) * cosine - slope),
    )
    bottom = (
        (amount + 1) - side * (amount - 1) * cosine + slope,
        2 * side * ((amount - 1) - side * (amount + 1) * cosine),
        (amount + 1) - side * (amount - 1) * cosine - slope,
    )
    return _biquad(sound, top, bottom)


def shape(sound: Sound, points: "list[tuple[float, float]]") -> Sound:
    """Colour with a smooth curve given as (hertz, dB) points. Minimum phase, so nothing smears ahead of an attack."""
    size = 4096
    hertz = np.fft.rfftfreq(size, 1 / RATE)
    known = np.log2([max(point[0], 1.0) for point in points])
    curve = np.interp(np.log2(np.maximum(hertz, 1.0)), known, [point[1] for point in points])
    log_size = np.maximum(curve, -90.0) * math.log(10.0) / 20.0
    cepstrum = np.fft.irfft(log_size, size)
    cepstrum[1 : size // 2] *= 2.0
    cepstrum[size // 2 + 1 :] = 0.0
    kernel = np.fft.irfft(np.exp(np.fft.rfft(cepstrum, size)), size)[: size // 2]
    kernel *= 0.5 + 0.5 * np.cos(np.pi * np.arange(size // 2) / (size // 2))
    return dsp.fftconvolve(sound, kernel)[: len(sound)]


def block_dc(sound: Sound) -> Sound:
    return high_pass(sound, 18.0, 1)


def warm(sound: Sound, drive: float = 1.0, lean: float = 0.12) -> Sound:
    """Soft saturation like a preamp pushed a little. `lean` adds even harmonics."""
    pushed = np.tanh(sound * drive + lean) - math.tanh(lean)
    return pushed / max(drive, 1e-9)


@njit(cache=True)
def _one_pole(sound: np.ndarray, up: np.ndarray, down: np.ndarray) -> np.ndarray:
    out = np.empty_like(sound)
    held = 0.0
    for i in range(len(sound)):
        pull = up[i] if sound[i] > held else down[i]
        held += pull * (sound[i] - held)
        out[i] = held
    return out


def follow(sound: Sound, attack: float, release: float) -> Sound:
    """How loud a sound is over time, with its own rise and fall in seconds."""
    count = len(sound)
    up = np.full(count, 1.0 - math.exp(-1.0 / max(attack * RATE, 1e-6)))
    down = np.full(count, 1.0 - math.exp(-1.0 / max(release * RATE, 1e-6)))
    return _one_pole(np.abs(sound), up, down)


def level_out(sound: Sound, threshold: float, ratio: float, attack: float = 0.004, release: float = 0.08) -> Sound:
    """A compressor. `threshold` is in dB."""
    loud = 20.0 * np.log10(follow(sound, attack, release) + 1e-9)
    over = np.maximum(0.0, loud - threshold)
    return sound * 10.0 ** (-over * (1.0 - 1.0 / ratio) / 20.0)
