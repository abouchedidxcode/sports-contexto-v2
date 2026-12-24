"""Things with strings: a dusty upright piano, a fat upright bass, a hollow guitar, and the wah."""

from __future__ import annotations

import math
from typing import NamedTuple

import numpy as np
from numba import njit

from .. import curves
from ..bodies import excite, sheet
from ..contacts import level, touches
from ..core import RATE, Sound, between, fade, mix, samples, to_peak, trim_tail
from ..filters import BAND, high_pass, low_pass, shape, sweep, warm
from ..rooms import in_room
from ..takes import recipe
from .dust import record

PIANO = (36, 40, 44, 48, 52, 55, 58, 61, 64, 67, 70, 73, 76, 80)
BASS = (28, 31, 34, 37, 40, 43, 46)
GUITAR = (50, 54, 58, 62, 66, 70, 74, 78)


def pitch_of(note: int) -> float:
    return 440.0 * 2.0 ** ((note - 69) / 12.0)


class Upright(NamedTuple):
    """An old piano, as numbers."""

    slope: float
    """How fast the overtones get quieter, dB for the first one."""
    curve: float
    dark: float
    """Hz over which another 10 dB are lost."""
    dip: float
    """How deep the hammer cuts the overtones that have a node under it."""
    uneven: float
    """dB from one overtone to the next. Wood does that."""
    long: float
    """Seconds until middle C is gone."""
    loss: float
    """How much sooner each next overtone goes."""
    quick: float
    """Share of the sound that dies in the first part of the fall."""
    pace: float
    """How long that first part is, against the whole."""
    flash: float
    """dB of extra top in the first few hundredths of a second."""
    knock: float
    thump: float
    cents: float
    """How far the three strings of a note have drifted apart."""


UPRIGHT = Upright(7.7, 0.65, 1300.0, 0.77, 4.0, 12.0, 0.40, 0.55, 0.36, 0.6, 0.45, 0.22, 1.0)


def piano_note(rng: np.random.Generator, note: int, set_up: Upright = UPRIGHT) -> Sound:
    """
    Three strings struck by felt. Real strings are a little sharp in their overtones, two of the three are never quite in tune, and the
    sound dies fast at first and slowly after: the strings push together into the wood, drift apart, and then nobody pushes any more.
    """
    hertz = pitch_of(note)
    seconds = 2.3 if note < 60 else 2.0
    count = samples(seconds)
    time = np.arange(count) / RATE
    bend = 0.00042 * 2.0 ** ((note - 60) / 9.0) if note > 48 else 0.00026
    low = max(0.0, (60 - note) / 12.0)
    out = np.zeros(count)
    first = 20.0 * math.log10(abs(math.sin(math.pi * 0.121)) * 1.1 + 0.16)
    for number in range(1, min(34, int(9000.0 / hertz)) + 1):
        partial = hertz * number * math.sqrt(1.0 + bend * number * number)
        slope = -set_up.slope * (number - 1) ** set_up.curve / (1.0 + 0.30 * low) - partial / set_up.dark
        weak = -7.0 * low if number == 1 else 0.0
        dip = 20.0 * math.log10(abs(math.sin(math.pi * number * 0.121)) * 1.1 + 0.16) - first
        strength = 10.0 ** ((slope + weak + set_up.dip * dip + rng.normal(0.0, set_up.uneven)) / 20.0)
        long = set_up.long * (262.0 / hertz) ** 0.55 / (1.0 + set_up.loss * (number - 1))
        fall = set_up.quick * np.exp(-6.9 * time / (long * set_up.pace)) + (1.0 - set_up.quick) * np.exp(-6.9 * time / long)
        if set_up.flash > 0 and number > 1:
            fall = fall + (10.0 ** (set_up.flash * min(1.0, number / 6.0) / 20.0) - 1.0) * np.exp(-time / 0.030)
        for cents in (-1.05, 0.15, 0.9):
            tuned = partial * 2.0 ** ((cents * set_up.cents + rng.normal(0.0, 0.4)) / 1200.0)
            out += strength * fall * np.sin(2.0 * np.pi * tuned * time + rng.uniform(0.0, 0.8)) / 3.0
    out *= 1.0 - np.exp(-time / 0.0013)
    board = sheet(rng, 75.0, 2400.0, 130, 0.16, 0.03, -2.4, 4.0)
    knock = excite(board, touches(rng, 0.0016, 22.0, 2100.0, 0.4), 0.2)
    thump = excite(sheet(rng, 48.0, 420.0, 60, 0.20, 0.09, -3.0, 4.0), curves.strike_shape(0.006), 0.22)
    parts = [(to_peak(out), 0.0, 1.0), (level(knock), 0.0, set_up.knock), (level(thump), 0.0, set_up.thump)]
    return fade(mix(parts)[:count], 0.0, 0.45)


@recipe("band.piano", notes=PIANO)
def piano(rng: np.random.Generator, take: int) -> Sound:
    """An upright in a school gym, sampled off a record."""
    return pressed_piano(rng, in_room(piano_note(rng, PIANO[take]), "studio", 0.20, 0.25))


def pressed_piano(rng: np.random.Generator, raw: Sound) -> Sound:
    worn = record(rng, shape(raw, [(60, -3), (180, 1), (420, -1), (1300, 2.5), (3500, 1), (8000, -8)]), 3.0, 65.0, 6800.0, 1.25)
    return trim_tail(to_peak(worn, -1.0), -44.0, 0.12)


class Standup(NamedTuple):
    """A double bass and the finger that pulls it, as numbers."""

    spot: float
    """Where along the string the finger pulls."""
    slope: float
    dark: float
    """Hz over which another 8.7 dB are lost."""
    long: float
    loss: float
    uneven: float
    bloom: float
    """How much later the growl opens than the note."""
    finger: float
    box: float
    """The wooden body answering the pull."""
    drive: float
    lean: float
    slide: float
    """Half tones the string is stretched by the pull."""


STANDUP = Standup(0.25, 1.14, 425.0, 5.0, 0.14, 0.6, 0.19, 0.55, 0.05, 1.5, 0.18, 0.6)


def bass_note(rng: np.random.Generator, note: int, set_up: Standup = STANDUP) -> Sound:
    """A finger on a gut string. The lowest tone is there for headphones, the growl two octaves up is what a phone plays."""
    hertz = pitch_of(note)
    count = samples(1.35)
    time = np.arange(count) / RATE
    glide = hertz * 2.0 ** (set_up.slide * np.exp(-time / 0.018) / 12.0)
    turn = 2.0 * np.pi * np.cumsum(glide) / RATE
    out = np.zeros(count)
    for number in range(1, 25):
        if hertz * number > 2800.0:
            break
        strength = (abs(math.sin(math.pi * number * set_up.spot)) + 0.05) / number**set_up.slope * math.exp(-hertz * number / set_up.dark)
        strength *= 10.0 ** (rng.normal(0.0, set_up.uneven) / 20.0)
        fall = np.exp(-6.9 * time / (set_up.long / (1.0 + set_up.loss * number)))
        bloom = 1.0 if number < 3 else 1.0 - set_up.bloom * np.exp(-time / 0.05)
        out += strength * fall * bloom * np.sin(turn * number * math.sqrt(1.0 + 0.00012 * number * number) + 0.3 * number)
    out *= 1.0 - np.exp(-time / 0.0028)
    finger = excite(sheet(rng, 90.0, 1500.0, 60, 0.05, 0.012, -2.5, 4.0), touches(rng, 0.0035, 18.0, 900.0, 0.3), 0.06)
    box = excite(sheet(rng, 62.0, 520.0, 40, 0.16, 0.06, -2.0, 5.0), curves.strike_shape(0.008), 0.2)
    whole = mix([(to_peak(out), 0.0, 1.0), (level(finger), 0.0, set_up.finger), (level(box), 0.0, set_up.box)])[:count]
    return fade(warm(whole * set_up.drive, 1.0, set_up.lean), 0.0, 0.3)


@recipe("band.bass", notes=BASS)
def bass(rng: np.random.Generator, take: int) -> Sound:
    return pressed_bass(bass_note(rng, BASS[take]))


def pressed_bass(raw: Sound) -> Sound:
    return trim_tail(to_peak(shape(high_pass(to_peak(raw), 34.0), [(35, -2), (60, 0), (180, 1), (420, 1), (800, 1), (1600, -4), (3500, -14)]), -1.0), -40.0, 0.10)


@njit(cache=True)
def _pluck(count: int, delay: float, push: np.ndarray, keep: float, soften: float) -> np.ndarray:
    size = int(delay) + 4
    line = np.zeros(size)
    out = np.zeros(count)
    held = 0.0
    whole = int(delay)
    part = delay - whole
    for i in range(count):
        first = line[(i - whole) % size]
        second = line[(i - whole - 1) % size]
        value = first + part * (second - first)
        held += (1.0 - soften) * (value - held)
        now = (push[i] if i < len(push) else 0.0) + keep * held
        line[i % size] = now
        out[i] = now
    return out


def string(rng: np.random.Generator, hertz: float, seconds: float, hard: float, ring: float, dull: float, spot: float = 0.14, pickup: float = 0.27, comb: float = 0.72) -> Sound:
    """
    A plucked string: a burst from the pick runs back and forth and loses its top on every trip. `spot` is where it is plucked and
    `pickup` where it is heard, as shares of its length. Both take overtones out, which is what makes a guitar a guitar.
    """
    period = RATE / hertz
    size = int(period)
    burst = low_pass(rng.standard_normal(size + 64), 1700.0 + 5200.0 * hard, 1)[:size]
    burst = burst - burst.mean()
    at = max(2, int(size * spot))
    push = burst.copy()
    push[at:] -= burst[: size - at] * 0.92
    keep = 10.0 ** (-3.0 / (hertz * ring))
    lag = dull / (1.0 - dull) if dull < 1 else 0.0
    out = _pluck(samples(seconds), period - lag, push, keep, dull)
    catch = max(1, int(period * pickup))
    picked = out.copy()
    picked[catch:] -= comb * out[: len(out) - catch]
    return fade(picked, 0.0, min(0.25, seconds * 0.3))


class Hollow(NamedTuple):
    """A hollow guitar, the hand on it and the small amplifier behind it, as numbers."""

    hard: float
    ring: float
    dull: float
    spot: float
    pickup: float
    comb: float
    twin: float
    """How much of a second, slightly wrong string rings along."""
    pick: float
    body: float
    drive: float
    voice: float
    """dB at 2 kHz, where the amplifier speaks."""
    top: float
    """dB at 5 kHz."""


HOLLOW = Hollow(0.28, 3.5, 0.44, 0.085, 0.41, 0.25, 0.23, 0.20, 0.08, 2.8, 2.4, -14.5)


def guitar_note(rng: np.random.Generator, note: int, set_up: Hollow = HOLLOW) -> Sound:
    hertz = pitch_of(note)
    ring = set_up.ring * (220.0 / hertz) ** 0.35
    raw = string(rng, hertz, 1.5, set_up.hard, ring, set_up.dull, set_up.spot, set_up.pickup, set_up.comb)
    twin = string(rng, hertz * 2.0 ** (between(rng, 0.8, 1.8) / 1200.0), 1.5, set_up.hard * 0.8, ring * 0.75, min(0.6, set_up.dull * 1.2), set_up.spot * 1.3, set_up.pickup, set_up.comb)
    pick = excite(sheet(rng, 400.0, 5200.0, 70, 0.020, 0.005, -0.8, 5.0), touches(rng, 0.0010, 10.0, 3200.0, 0.6), 0.03)
    box = excite(sheet(rng, 90.0, 900.0, 50, 0.12, 0.03, -2.5, 4.0), to_peak(raw)[: samples(0.05)], 0.12)
    dry = mix([(to_peak(raw), 0.0, 1.0), (to_peak(twin), 0.0004, set_up.twin), (level(pick), 0.0, set_up.pick), (level(box), 0.0, set_up.body)])
    amp = warm(high_pass(dry, 75.0) * set_up.drive, 1.0, 0.14)
    return shape(amp, [(80, -6), (150, 0), (420, 1), (900, -1), (2000, set_up.voice), (3200, set_up.voice * 0.4), (5000, set_up.top), (9000, set_up.top - 14.0)])


@recipe("band.guitar", notes=GUITAR)
def guitar(rng: np.random.Generator, take: int) -> Sound:
    """A hollow guitar into a small warm amplifier, played with a thumb and a soft pick."""
    return pressed_guitar(rng, guitar_note(rng, GUITAR[take]))


def pressed_guitar(rng: np.random.Generator, raw: Sound) -> Sound:
    worn = record(rng, in_room(to_peak(raw), "studio", 0.16, 0.2), 2.5, 80.0, 6200.0, 1.3)
    return trim_tail(to_peak(worn, -1.0), -40.0, 0.12)


@recipe("band.wah", 5)
def wah(rng: np.random.Generator, take: int) -> Sound:
    """Muted strings scratched while a foot rocks the pedal: wak, ka, wah."""
    long, ring, up = ((0.17, 0.10, True), (0.11, 0.06, False), (0.34, 0.75, True), (0.13, 0.07, True), (0.24, 0.40, False))[take % 5]
    count = samples(long + 0.05)
    out = np.zeros(count)
    notes = (55, 60, 63, 67)
    for number, note in enumerate(notes if up else notes[::-1]):
        tone = string(rng, pitch_of(note), long, 0.95, ring, 0.12)
        at = samples(0.0035 * number)
        out[at : at + len(tone)] += tone[: count - at]
    time = np.arange(count) / RATE
    scrape = rng.standard_normal(count) * (np.exp(-time / 0.012) + 0.16 * np.exp(-time / (long * 0.4)))
    raw = to_peak(out) + 0.40 * scrape
    rock = curves.path([(0, 0.0), (long * 0.45, 1.0), (long, 0.55), (long + 0.05, 0.4)] if up else [(0, 0.85), (long * 0.3, 0.6), (long, 0.0), (long + 0.05, 0.0)], long + 0.05)[:count]
    pedal = 430.0 * (2350.0 / 430.0) ** rock
    talk = sweep(raw, pedal, 5.0, BAND) + 0.35 * sweep(raw, pedal * 2.6, 3.0, BAND) + 0.06 * raw
    voice = warm(level(talk) * 1.6, 1.0, 0.1) * curves.swell(count, 0.0015, long * 0.72, long * 0.28)
    return trim_tail(to_peak(record(rng, voice, 0.0, 170.0, 6500.0, 1.2), -1.0), -44.0, 0.01)
