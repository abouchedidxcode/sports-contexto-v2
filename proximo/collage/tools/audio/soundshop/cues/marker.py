"""A fat felt marker on card: dense rubbing with a voice of its own, quick starts and stops, and now and then a squeak."""

from __future__ import annotations

from typing import List, NamedTuple, Tuple

import numpy as np

from .. import curves
from ..bodies import excite, sheet
from ..contacts import answer, level, table, touches
from ..core import RATE, Sound, around, between, place, samples, to_peak, trim_tail
from ..filters import BAND, high_pass, shape, sweep
from ..rooms import in_room
from ..takes import recipe


class Felt(NamedTuple):
    bright: float  # where the felt hisses loudest, in hertz
    bright_width: float
    body: float  # the hollow of the pen
    body_width: float
    board: float  # lowest pitch of the card and desk under it
    board_ring: float
    rough: float  # unevenness per octave of time, dB
    slowest: float  # slowest unevenness, times a second
    ease: float  # loudness against speed
    air: float  # plain hiss
    pen: float
    middle: float
    desk: float
    slant: float  # dB at the very top


FELT = Felt(11_200, 3.0, 1250, 3.2, 300, 0.010, 1.9, 20, 0.85, 0.15, 0.62, 0.68, 0.42, 5.0)


def rub(rng: np.random.Generator, speed: Sound, felt: Felt) -> Sound:
    """Felt dragged over card. The faster it goes the louder and the brighter, and the pen's own pitches lean with the hand."""
    count = len(speed)
    force = np.maximum(speed, 0.0) ** felt.ease * curves.gusts(rng, count, felt.rough, felt.slowest, 900.0)
    grain = rng.standard_normal(count) * force
    lean = curves.wander(rng, count, 7.0, 0.88, 1.14)
    hiss = sweep(grain, felt.bright * (0.72 + 0.28 * speed) * lean, felt.bright_width, BAND)
    hollow = sweep(grain, felt.body * lean, felt.body_width, BAND) + 0.7 * sweep(grain, felt.body * 2.35 / lean, felt.body_width * 1.4, BAND)
    middle = sweep(grain, felt.body * 4.6 * lean**0.5, 2.4, BAND)
    board = excite(sheet(rng, felt.board, 3200.0, 120, felt.board_ring, 0.004, -3.0, 5.0), grain)[:count]
    layers = [(grain, felt.air), (hiss, 1.0), (hollow, felt.pen), (middle, felt.middle), (board, felt.desk)]
    return np.sum([layer * share / (float(np.std(layer)) + 1e-9) for layer, share in layers], axis=0) * float(np.std(force * speed))


def squeak(rng: np.random.Generator, seconds: float, base: float) -> Sound:
    """Felt sticking and slipping: a buzzy stack of overtones that slides up and gives out."""
    count = samples(seconds)
    glide = base * curves.path([(0, 0.88), (seconds * 0.35, 1.0), (seconds, 1.16)], seconds) * curves.wander(rng, count, 60.0, 0.985, 1.015)
    turn = 2.0 * np.pi * np.cumsum(glide) / RATE
    wave = np.sum([np.sin(turn * number + number * 1.7) / number**0.9 for number in range(1, 11)], axis=0)
    return wave * curves.wander(rng, count, 90.0, 0.35, 1.0) * curves.swell(count, 0.010, seconds - 0.03, 0.02)


def write(rng: np.random.Generator, strokes: "List[Tuple[float, float]]", squeaks: "Tuple[int, ...]", felt: Felt = FELT) -> Sound:
    """Strokes are (seconds drawn, seconds lifted after). The tip taps down, drags with one or two turns of the wrist, and lifts."""
    out = np.zeros(samples(sum(drawn + lifted for drawn, lifted in strokes) + 0.06))
    at = 0.002
    for number, (drawn, lifted) in enumerate(strokes):
        count = samples(drawn)
        edges = curves.swell(count, between(rng, 0.005, 0.012), max(0.0, drawn - 0.03), 0.014)
        bends = curves.wander(rng, count, 11.0, 0.42, 1.0) * curves.path([(0, 0.72), (drawn * between(rng, 0.35, 0.75), 1.0), (drawn, 0.8)], drawn)
        line = rub(rng, edges * bends, felt) * between(rng, 0.75, 1.0)
        if number in squeaks:
            long = min(drawn * 0.6, between(rng, 0.045, 0.075))
            cry = squeak(rng, long, around(rng, 780.0, 0.12))
            line = place(line, cry, between(rng, 0.1, 0.35) * drawn, 0.42 * float(np.std(line)))[:count]
        out = place(out, line, at + 0.002)
        out = place(out, answer(table(rng, 0.6), touches(rng, 0.0012, 14.0, 3800.0, 0.8), 0.05), at, 1.5 * float(np.std(line)))
        at += drawn + lifted
    out = shape(out, [(80, -3), (300, 0), (9000, 0), (16_000, felt.slant)])
    return trim_tail(to_peak(high_pass(in_room(level(out), "desk", 0.16), 70.0), -1.0), -44.0, 0.012)


@recipe("marker.short", 5)
def short(rng: np.random.Generator, take: int) -> Sound:
    """Two or three quick strokes, about a third of a second: enough for a rank on a tag."""
    plans = [
        [(0.085, 0.026), (0.070, 0.022), (0.115, 0.0)],
        [(0.10, 0.030), (0.15, 0.0)],
        [(0.065, 0.024), (0.06, 0.022), (0.065, 0.024), (0.09, 0.0)],
        [(0.13, 0.028), (0.11, 0.0)],
        [(0.075, 0.026), (0.12, 0.024), (0.085, 0.0)],
    ]
    return write(rng, plans[take % 5], (1,) if take in (1, 4) else ())


@recipe("marker.long", 4)
def long(rng: np.random.Generator, take: int) -> Sound:
    """A name, a circle or a thick underline."""
    plans = [
        [(0.12, 0.034), (0.10, 0.028), (0.16, 0.034), (0.13, 0.034), (0.30, 0.0)],
        [(0.55, 0.045), (0.38, 0.0)],
        [(0.10, 0.028), (0.09, 0.028), (0.14, 0.034), (0.09, 0.028), (0.12, 0.034), (0.22, 0.0)],
        [(0.80, 0.0)],
    ]
    return write(rng, plans[take % 4], (2,) if take in (0, 2) else (1,) if take == 1 else ())
