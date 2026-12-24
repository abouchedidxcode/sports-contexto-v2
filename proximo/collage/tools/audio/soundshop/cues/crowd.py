"""The people in the stands: warm, near enough to be with you, never against you."""

from __future__ import annotations

from typing import Callable, List, Sequence, Tuple

import numpy as np

from .. import curves
from ..core import RATE, Sound, around, between, pad_to, place, samples, to_peak, trim_tail
from ..filters import high_pass, level_out, shape, warm
from ..rooms import far, in_room
from ..takes import recipe
from ..voices import Throat, breathy_h, finger_whistle, one_clap, say, somebody

Voice = Callable[[np.random.Generator], Sound]
OOH = (139.0, 185.0, 277.0)
AWW = (147.0, 196.0, 294.0)
YELL = (220.0, 294.0, 370.0, 494.0)


def gathered(rng: np.random.Generator, hertz: float, centres: "Sequence[float]", pull: float = 0.72) -> float:
    """People in a crowd slide toward each other's note without knowing it. That is why a crowd has a tune and a noise has none."""
    octaves = np.log2(hertz / np.asarray(centres))
    nearest = float(octaves[int(np.argmin(np.abs(octaves)))])
    return hertz * 2.0 ** (-pull * nearest + rng.normal(0.0, 0.022))


def together(rng: np.random.Generator, voice: Voice, people: int, spread: float, near: float, deep: float, skew: float = 1.0) -> Sound:
    """Each person has a seat. The further away, the softer, the duller and the later, and nobody starts at the same instant."""
    out = np.zeros(samples(0.5))
    for _ in range(people):
        metres = near + (deep - near) * rng.uniform() ** 1.5
        late = spread * rng.uniform() ** skew + (metres - near) / 343.0
        person = voice(rng)
        person = person / (float(np.sqrt(np.mean(person**2))) + 1e-9)
        out = place(out, far(person, metres), late, between(rng, 0.6, 1.25))
    return out / np.sqrt(people)


def hall(sound: Sound, wet: float, tail: float, ceiling: float = -14.0) -> Sound:
    """A small dry hall and a gentle hand on the loudest voices."""
    out = in_room(sound, "gym", wet, tail)
    out = level_out(to_peak(out), ceiling, 2.2, 0.01, 0.12)
    return high_pass(warm(to_peak(out), 1.1, 0.04), 90.0)


def glide(marks: "Sequence[Tuple[float, float]]", seconds: float) -> Sound:
    """A pitch line from (seconds, semitones) marks, as a multiplier."""
    return 2.0 ** (curves.path(marks, seconds) / 12.0)


def ooh_voice(rng: np.random.Generator) -> Sound:
    who = somebody(rng)
    seconds = between(rng, 1.05, 1.5)
    top = between(rng, 0.28, 0.48)
    lift = between(rng, 3.8, 5.4)
    pitch = gathered(rng, who.pitch * between(rng, 1.15, 1.5), OOH) * glide([(0, 0), (top, lift), (seconds * 0.7, lift * 0.45), (seconds, -2.0)], seconds)
    loud = curves.path([(0, 0.0), (0.09, 0.45), (top, 1.0), (seconds * 0.7, 0.55), (seconds, 0.0)], seconds)
    return say(rng, who, [(0, "u"), (top, "o"), (seconds * 0.6, "u"), (seconds, "u")], pitch, loud, 0.35)


def aww_voice(rng: np.random.Generator) -> Sound:
    who = somebody(rng)
    seconds = between(rng, 0.95, 1.4)
    high = between(rng, 2.0, 3.2)
    pitch = gathered(rng, who.pitch * between(rng, 1.2, 1.55), AWW) * glide([(0, high - 1.5), (0.14, high), (seconds * 0.55, high * 0.5), (seconds, -3.0)], seconds)
    loud = curves.path([(0, 0.0), (0.11, 0.9), (0.3, 1.0), (seconds * 0.7, 0.5), (seconds, 0.0)], seconds)
    return say(rng, who, [(0, "a"), (0.2, "aw"), (seconds, "o")], pitch, loud, 0.30)


def shout(rng: np.random.Generator, long: float = 1.0) -> Sound:
    """Whatever comes out when a shot goes in: yeah, woo, hey, ohh, a plain yell."""
    who = somebody(rng)
    kind = int(rng.choice(5, p=(0.30, 0.10, 0.12, 0.18, 0.30)))
    seconds = between(rng, 0.65, 1.7) * long
    shapes = [[(0, "i"), (0.09, "e"), (seconds * 0.6, "ae"), (seconds, "a")], [(0, "u"), (0.10, "u"), (seconds, "u")], [(0, "e"), (seconds * 0.5, "e"), (seconds, "i")],
              [(0, "o"), (seconds, "o")], [(0, "ae"), (seconds, "a")]]
    rise = between(rng, 1.0, 6.0) if kind != 1 else between(rng, 5.0, 10.0)
    pitch = gathered(rng, who.pitch * between(rng, 1.7, 2.4), YELL, 0.6) * glide([(0, 0), (seconds * 0.3, rise), (seconds * 0.7, rise * 0.8), (seconds, -2.0)], seconds)
    loud = curves.path([(0, 0.0), (0.045, 0.8), (seconds * 0.35, 1.0), (seconds * 0.8, 0.6), (seconds, 0.0)], seconds)
    return say(rng, who, shapes[kind], pitch, loud, between(rng, 0.35, 0.70))


def talk(rng: np.random.Generator, who: Throat, seconds: float) -> Sound:
    """Somebody chatting. No words, only the rhythm and tune of them."""
    out = np.zeros(samples(seconds + 0.6))
    at = between(rng, 0.0, 0.5)
    vowels = ("a", "ae", "e", "i", "o", "u", "uh", "er")
    base = who.pitch * between(rng, 0.95, 1.3)
    while at < seconds:
        phrase = int(rng.integers(3, 9))
        for number in range(phrase):
            long = between(rng, 0.09, 0.24)
            tune = base * 2.0 ** ((3.0 * (1.0 - number / phrase) + rng.normal(0.0, 1.4)) / 12.0)
            pitch = np.linspace(tune * 1.03, tune * 0.95, samples(long))
            first, second = str(rng.choice(vowels)), str(rng.choice(vowels))
            loud = np.sin(np.pi * np.linspace(0.0, 1.0, len(pitch)) ** 0.7) ** 0.8 * between(rng, 0.5, 1.0)
            out = place(out, say(rng, who, [(0, first), (long, second)], pitch, loud, 0.15), at)
            if rng.uniform() < 0.35:
                out = place(out, breathy_h(rng, between(rng, 0.03, 0.07), 2.8), at - 0.03, 0.006)
            at += long + between(rng, 0.0, 0.05)
        at += rng.exponential(0.8) + 0.15
    return out[: samples(seconds + 0.6)]


def applause(rng: np.random.Generator, people: int, seconds: float, rise: float, fall: float, near: float, deep: float) -> Sound:
    out = np.zeros(samples(seconds))
    for _ in range(people):
        metres = near + (deep - near) * rng.uniform() ** 0.7
        beat = between(rng, 0.17, 0.27)
        at = rise * rng.uniform() ** 0.6 + metres / 343.0
        stop = seconds - fall * rng.uniform() ** 1.3
        hands = [one_clap(rng) for _ in range(3)]
        while at < stop - 0.05:
            out = place(out, far(hands[int(rng.integers(0, 3))], metres), at, between(rng, 0.6, 1.0))
            at += beat * between(rng, 0.92, 1.08)
    return pad_to(out, samples(seconds))


@recipe("crowd.ooh", 3)
def ooh(rng: np.random.Generator, take: int) -> Sound:
    """A whole section leaning forward."""
    out = together(rng, ooh_voice, 46, 0.20, 5.0, 26.0, 1.4)
    return trim_tail(to_peak(shape(hall(out, 0.16, 0.40), [(120, 0), (700, 1), (3000, 0), (8000, -4)]), -1.0), -40.0, 0.12)


@recipe("crowd.aww", 3)
def aww(rng: np.random.Generator, take: int) -> Sound:
    """The kind they make for somebody they like."""
    out = together(rng, aww_voice, 40, 0.22, 5.0, 26.0, 1.4)
    return trim_tail(to_peak(shape(hall(out, 0.16, 0.40), [(120, 1), (700, 1), (2500, -2), (8000, -8)]), -1.0), -40.0, 0.12)


def celebration(rng: np.random.Generator, people: int, clappers: int, seconds: float, burst: float) -> Sound:
    first = together(rng, shout, people, burst, 4.0, 30.0, 1.6)
    more = together(rng, lambda inner: shout(inner, 1.25), people // 2, seconds * 0.55, 6.0, 32.0, 1.1)
    voices = place(first / (float(np.std(first)) + 1e-9), more / (float(np.std(more)) + 1e-9), 0.18, 0.55)
    count = samples(seconds)
    voices = pad_to(voices, count) * curves.path([(0, 1.0), (seconds * 0.45, 0.85), (seconds, 0.0)], seconds)
    voices = shape(voices / (float(np.std(voices)) + 1e-9), [(200, -3), (450, 0), (850, 9), (1500, 2), (3000, -4), (6000, -8)])
    voices = voices / float(np.std(voices))
    hands = applause(rng, clappers, seconds, 0.5, seconds * 0.55, 4.0, 26.0) * curves.path([(0, 0.6), (seconds * 0.4, 1.0), (seconds, 0.0)], seconds)
    out = voices + 0.34 * hands / (float(np.std(hands)) + 1e-9)
    for _ in range(1 + int(rng.integers(0, 2))):
        out = place(out, far(finger_whistle(rng, between(rng, 0.35, 0.6), around(rng, 2500.0, 0.15)), 14.0), between(rng, 0.25, seconds * 0.45), 0.85)
    return out[:count]


@recipe("crowd.cheer", 3)
def cheer(rng: np.random.Generator, take: int) -> Sound:
    """A good guess: a few rows up on their feet."""
    out = celebration(rng, 34, 16, between(rng, 1.9, 2.2), 0.30)
    return trim_tail(to_peak(shape(hall(out, 0.18, 0.4), [(120, 0), (4000, 0), (9000, -4)]), -1.0), -38.0, 0.2)


@recipe("crowd.roar", 3)
def roar(rng: np.random.Generator, take: int) -> Sound:
    """The whole building."""
    seconds = between(rng, 2.9, 3.2)
    out = celebration(rng, 90, 34, seconds, 0.34)
    floor = np.zeros(samples(seconds))
    for _ in range(60):
        at = between(rng, 0.1, seconds - 0.4)
        thud = curves.strike_shape(0.02)
        floor = place(floor, thud * np.sin(2 * np.pi * 70 * np.arange(len(thud)) / RATE + 0.5), at, between(rng, 0.2, 1.0))[: len(floor)]
    out += 0.16 * floor / (float(np.std(floor)) + 1e-9) * curves.path([(0, 0.2), (0.5, 1.0), (seconds, 0.0)], seconds)
    return trim_tail(to_peak(shape(hall(out, 0.22, 0.5, -16.0), [(100, 3), (450, 1), (4000, 0), (9000, -5)]), -1.0), -38.0, 0.3)


@recipe("crowd.clap", 4)
def clap(rng: np.random.Generator, take: int) -> Sound:
    """Everybody claps once, together the way a crowd is together."""
    out = np.zeros(samples(0.35))
    for _ in range(70):
        metres = 4.0 + 24.0 * rng.uniform() ** 0.7
        out = place(out, far(one_clap(rng), metres), 0.022 + rng.normal(0.0, 0.0105) + (metres - 4.0) / 1400.0, between(rng, 0.6, 1.0))
    return trim_tail(to_peak(hall(out, 0.10, 0.18, -10.0), -1.0), -40.0, 0.05)


@recipe("crowd.murmur", 1)
def murmur(rng: np.random.Generator, take: int) -> Sound:
    """People finding their seats. It loops: the end runs into the start without a seam."""
    seconds, seam = 9.0, 0.6
    out = np.zeros(samples(seconds + seam))
    for _ in range(44):
        metres = 7.0 + 30.0 * rng.uniform() ** 0.6
        person = talk(rng, somebody(rng), seconds + seam)
        person = person / (float(np.std(person)) + 1e-9)
        out = place(out, far(person, metres), 0.0, between(rng, 0.6, 1.1))[: len(out)]
    out = in_room(out, "gym", 0.45, 0.8)[: samples(seconds + seam)]
    out = level_out(to_peak(out), -18.0, 2.0, 0.02, 0.2)
    size = samples(seam)
    ramp = np.sin(0.5 * np.pi * np.arange(size) / size)
    loop = out[: samples(seconds)].copy()
    loop[:size] = loop[:size] * ramp + out[samples(seconds) :][:size] * ramp[::-1]
    return to_peak(shape_loop(loop), -3.0)


def shape_loop(loop: Sound) -> Sound:
    """Colour a loop as if it had been running forever, so the seam stays silent."""
    twice: List[Sound] = [loop, loop]
    return high_pass(shape(np.concatenate(twice), [(120, -2), (500, 0), (2500, -1), (7000, -8)]), 110.0)[len(loop) :]


@recipe("crowd.hey", 3)
def hey(rng: np.random.Generator, take: int) -> Sound:
    """One "hey!" from a dozen friends, for the band."""

    def voice(inner: np.random.Generator) -> Sound:
        who = somebody(inner)
        seconds = between(inner, 0.17, 0.25)
        pitch = who.pitch * between(inner, 1.55, 2.0) * glide([(0, 1.0), (0.05, 2.5), (seconds, -3.0)], seconds)
        loud = curves.path([(0, 0.0), (0.018, 0.9), (0.07, 1.0), (seconds, 0.0)], seconds)
        return say(inner, who, [(0, "e"), (seconds * 0.6, "e"), (seconds, "i")], pitch, loud, 0.8)

    out = together(rng, voice, 16, 0.022, 2.0, 7.0)
    puff = breathy_h(rng, 0.05, 1.1)
    out = place(pad_to(out, len(out) + samples(0.03)), puff, 0.0, 0.5 * float(np.std(out)))
    return trim_tail(to_peak(hall(out, 0.10, 0.2, -10.0), -1.0), -42.0, 0.03)
