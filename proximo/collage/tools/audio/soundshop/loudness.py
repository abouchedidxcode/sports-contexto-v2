"""How loud a sound is to an ear, so that takes of one cue match and the mix can be written in one unit."""

from __future__ import annotations

import numpy as np
from scipy import signal as dsp

from .core import RATE, Sound, samples

SHELF = ([1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585])
HIGH = ([1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621])
WINDOW = 0.1


def weighted(sound: Sound) -> Sound:
    """The K curve of ITU-R BS.1770 at 48 kHz: less bass, a little more top."""
    return dsp.lfilter(*HIGH, dsp.lfilter(*SHELF, sound))


def loudness(sound: Sound) -> float:
    """
    The loudest tenth of a second in dB. A tenth of a second is about as long as an ear adds up, so a very short click counts for less
    than a longer sound with the same peak.
    """
    size = samples(WINDOW)
    power = np.concatenate([np.zeros(size), weighted(sound) ** 2, np.zeros(size)])
    total = np.cumsum(power)
    loudest = float(np.max(total[size:] - total[:-size])) / size
    return float(-0.691 + 10.0 * np.log10(loudest + 1e-12))


def loudest_at(sound: Sound) -> float:
    """Seconds from the start to the moment an eye would match with it: the top of a 6 ms running level."""
    size = samples(0.006)
    level = np.convolve(weighted(sound) ** 2, np.ones(size) / size, mode="same")
    return float(np.argmax(level)) / RATE
