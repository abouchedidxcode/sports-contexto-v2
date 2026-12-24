"""The ball and what it meets: floor, rim, backboard and net, and rubber soles on the court."""

from __future__ import annotations

import math
from typing import Sequence, Tuple

import numpy as np

from .. import curves
from ..bodies import Body, body, excite, ring_modes, sheet
from ..contacts import air, answer, card, level, steel, table, touches, weight
from ..core import RATE, Sound, around, between, mix, place, samples, silence, to_peak, trim_tail
from ..filters import BAND, high_pass, shape, sweep
from ..grains import snaps
from ..rooms import in_room
from ..takes import recipe
from .slaps import dense, press

SKIN_RADIUS = 0.1185
WARM_AIR = 344.0
CAVITY = (2.0816, 3.3421, 4.4934, 4.5141, 5.6467, 5.9404, 6.7565, 7.2899)


def hollow(rng: np.random.Generator, ring: float = 0.30) -> Body:
    """The air inside a basketball. These are the pitches of a hard sphere that size, and the reason a ball sounds like a ball."""
    base = WARM_AIR / (2.0 * math.pi * SKIN_RADIUS) * around(rng, 0.955, 0.015)
    hertz = np.array(CAVITY) * base
    rings = ring * np.array([1.0, 0.62, 0.42, 0.40, 0.30, 0.28, 0.22, 0.20]) * rng.uniform(0.85, 1.15, 8)
    return body(hertz, np.array([1.0, 0.50, 0.30, 0.34, 0.20, 0.17, 0.11, 0.10]) * rng.uniform(0.75, 1.25, 8), rings, rng.uniform(-0.4, 0.4, 8))


def skin(rng: np.random.Generator, hard: float = 1.0) -> Sound:
    """Pebbled leather flattening against something: a short crisp pat, all over in twenty thousandths of a second."""
    pebbles = touches(rng, 0.0034, 150.0 * hard, around(rng, 2300.0, 0.1), 0.7, 2.2)
    return mix([(level(pebbles), 0.0, 1.0), (level(air(rng, 0.014, 1250.0, 0.0012, 0.55)), 0.0, 0.9)])


def hoop_steel(rng: np.random.Generator, ring: float, bright: float = 0.0) -> Body:
    """
    A rim is a steel hoop bolted on at one side. Every bending pitch comes twice, a few per cent apart, once in the plane of the ring and once
    out of it, and the bolts shorten all of them.
    """
    flat = ring_modes(0.0172, 0.2286, many=16)
    out_of_plane = flat * np.linspace(0.90, 0.985, len(flat))
    hertz = np.concatenate([flat, out_of_plane, flat * 1.035]) * around(rng, 1.0, 0.008) * rng.uniform(0.988, 1.012, 48)
    levels = 10.0 ** ((-(1.9 - bright) * np.log2(hertz / 700.0) + rng.normal(0.0, 3.5, 48)) / 20.0) * np.minimum(1.0, (hertz / 700.0) ** 1.5)
    rings = ring * (hertz / 700.0) ** -0.35 * rng.uniform(0.55, 1.2, 48)
    return body(hertz, levels, np.minimum(rings, 1.4), rng.uniform(0.0, 2.0 * math.pi, 48))


def rattle(rng: np.random.Generator, first: float, times: int, shrink: float, loud: float = 1.0) -> Sound:
    """Bolts and springs chattering against the bracket, closer and quieter each time."""
    out = silence(0.05)
    at, gap = 0.0, first
    for _ in range(times):
        click = answer(steel(rng, 700.0, 8000.0, 0.022, 6.0), touches(rng, 0.0009, 9.0, 4200.0, 0.9), 0.03)
        knock = answer(sheet(rng, 160.0, 1400.0, 40, 0.06, 0.02, -2.0, 5.0), curves.strike_shape(0.0022), 0.06)
        hit = loud * between(rng, 0.55, 1.0)
        out = place(place(out, click, at, 0.7 * hit), knock, at, 0.8 * hit)
        at += gap * between(rng, 0.8, 1.2)
        gap *= shrink
        loud *= shrink**1.5
    return out


@recipe("ball.bounce", 5)
def bounce(rng: np.random.Generator, take: int) -> Sound:
    """One dribble on a wooden floor, close by."""
    soft = curves.strike_shape(0.0021)
    parts = [
        (weight(around(rng, 112.0, 0.05), 0.11, 1.7, 0.010, 1.8), 0.0, 0.40),
        (answer(table(rng, 0.95), curves.strike_shape(0.0048), 0.2), 0.0, 0.62),
        (answer(table(rng, 0.6), touches(rng, 0.004, 60.0, 1800.0, 0.5), 0.14), 0.0, 0.55),
        (answer(hollow(rng), soft, 0.34), 0.0006, 1.05),
        (level(skin(rng)), 0.0, 0.95),
    ]
    return press(shape(mix(parts), [(40, 0), (900, 0), (4000, 1), (12000, 0)]), "studio", 0.18, 1.35, 0.05, -46.0)


@recipe("ball.rim", 5)
def rim(rng: np.random.Generator, take: int) -> Sound:
    """Front of the iron: a dull clang with the ball's own hollow note in it, then the bracket shivers."""
    ring = between(rng, 0.42, 0.62)
    parts = [
        (answer(hoop_steel(rng, ring), curves.strike_shape(around(rng, 0.0010, 0.12)), 0.75), 0.0, 1.0),
        (answer(hoop_steel(rng, ring * 0.5, 1.6), touches(rng, 0.0012, 22.0, 3400.0, 0.8), 0.3), 0.0, 0.55),
        (answer(hollow(rng, 0.22), curves.strike_shape(0.009), 0.25), 0.001, 0.30),
        (answer(table(rng, 1.0), curves.strike_shape(0.005), 0.25), 0.0, 0.42),
        (level(skin(rng, 0.7)), 0.0, 0.45),
        (rattle(rng, between(rng, 0.036, 0.05), 4, 0.84), between(rng, 0.03, 0.045), 0.16),
    ]
    return press(shape(mix(parts), [(60, 0), (2500, 0), (7000, -2), (14000, -6)]), "studio", 0.2, 1.5, 0.08, -44.0)


@recipe("ball.board", 4)
def board(rng: np.random.Generator, take: int) -> Sound:
    """Off the glass: a deep hollow boom from the big flat board, a tock on top, and the rim shaking a little behind it."""
    pane = sheet(rng, 118.0, 3400.0, 130, 0.26, 0.04, -2.2, 4.5)
    parts = [
        (answer(pane, curves.strike_shape(around(rng, 0.0030, 0.1)), 0.42), 0.0, 1.0),
        (answer(sheet(rng, 420.0, 5200.0, 90, 0.045, 0.012, -1.0, 5.0), touches(rng, 0.0022, 30.0, 2600.0, 0.7), 0.06), 0.0, 0.70),
        (weight(around(rng, 96.0, 0.05), 0.14, 1.6, 0.012, 1.8), 0.0, 0.34),
        (answer(hollow(rng, 0.24), curves.strike_shape(0.010), 0.28), 0.001, 0.30),
        (level(skin(rng, 0.9)), 0.0, 0.40),
        (rattle(rng, 0.038, 5, 0.86), 0.022, 0.13),
    ]
    return press(mix(parts), "studio", 0.2, 1.45, 0.06, -44.0)


def cords(rng: np.random.Generator, marks: "Sequence[Tuple[float, float, float]]", seconds: float, thread: float) -> Sound:
    """
    A net is about a hundred short lengths of cord. The ball brushes over each one in turn, so the sound is many small brushes sliding past
    and not one hiss. `marks` are (seconds, how many a second, loudness).
    """
    count = samples(seconds)
    rate = curves.path([(at, many) for at, many, _ in marks], seconds)
    loud = curves.path([(at, force) for at, _, force in marks], seconds)
    out = np.zeros(count + samples(0.08))
    at = 0.0
    while at < seconds:
        index = min(int(at * RATE), count - 1)
        if loud[index] > 0.01:
            long = samples(between(rng, 0.020, 0.046))
            pitch = thread * around(rng, 1.0, 0.55) * (0.72 + 0.55 * loud[index])
            glide = pitch * np.linspace(0.85, 1.25, long)
            brush = sweep(rng.standard_normal(long), glide, between(rng, 0.6, 1.3), BAND) * np.sin(np.pi * np.linspace(0, 1, long) ** 0.7) ** 2
            out[index : index + long] += brush * loud[index] * between(rng, 0.4, 1.0)
        at += rng.exponential(1.0 / max(float(rate[index]), 60.0))
    return out


@recipe("ball.swish", 5)
def swish(rng: np.random.Generator, take: int) -> Sound:
    """Nothing but net: the ball drops in with a soft gulp, drags the cords down with it, and the net whips back up behind it."""
    fall = between(rng, 0.085, 0.105)
    marks = [(0.0, 700.0, 0.10), (0.022, 1500.0, 0.55), (fall * 0.8, 1900.0, 0.80), (fall + 0.012, 900.0, 0.36), (fall + 0.040, 2600.0, 1.0),
             (fall + 0.075, 1300.0, 0.50), (fall + 0.15, 500.0, 0.14), (fall + 0.24, 200.0, 0.0)]
    net = cords(rng, marks, fall + 0.25, around(rng, 2700.0, 0.08))
    parts = [
        (level(net), 0.0, 1.0),
        (level(air(rng, 0.055, 330.0, 0.010, 0.8)), 0.004, 0.42),
        (level(air(rng, 0.024, 1100.0, 0.006, 0.7)), fall + 0.026, 0.50),
        (answer(sheet(rng, 380.0, 6000.0, 60, 0.020, 0.005, -0.5, 6.0), touches(rng, 0.012, 14.0, 2800.0, 0.6), 0.03), fall + 0.045, 0.22),
    ]
    return trim_tail(to_peak(high_pass(in_room(shape(mix(parts), [(150, 0), (800, 0), (2500, 1.5), (6000, 0), (12000, -4), (18000, -10)]), "desk", 0.16), 90.0), -1.0), -44.0, 0.04)


@recipe("ball.slam", 4)
def slam(rng: np.random.Generator, take: int) -> Sound:
    """
    A dunk. First everything at once and very short: hands on the iron, the board booming, paper cracking. Then a hole, and in the hole the net
    cracks down, the bracket shivers and the rim snaps back up a quarter of a second later. The hole is what makes the first part heavy.
    """
    contact = touches(rng, 0.0060, 150.0, 2600.0, 0.85)
    pane = sheet(rng, 74.0, 2400.0, 120, 0.24, 0.05, -3.0, 4.5)
    hands = [
        (weight(around(rng, 54.0, 0.04), 0.30, 3.2, 0.017, 2.8), 0.0004, 1.0),
        (weight(around(rng, 112.0, 0.04), 0.16, 2.2, 0.009, 2.6), 0.0, 0.80),
        (answer(pane, curves.strike_shape(0.0034), 0.3), 0.0, 1.0),
        (answer(table(rng, 1.4), contact, 0.22), 0.0, 0.70),
        (answer(hoop_steel(rng, 0.22, 0.6), curves.strike_shape(0.0009), 0.3), 0.0, 0.62),
        (answer(sheet(rng, 380.0, 3400.0, 160, 0.050, 0.014, 0.4, 4.0), curves.strike_shape(0.0028), 0.16), 0.0, 0.95),
        (answer(card(rng, 0.8), contact, 0.06), 0.0, 0.70),
        (level(contact), 0.0, 0.42),
        (level(air(rng, 0.034, 1500.0, 0.0008, 0.55)), 0.0, 0.62),
    ]
    whip = cords(rng, [(0.0, 1200.0, 0.4), (0.03, 2400.0, 1.0), (0.09, 1200.0, 0.5), (0.2, 300.0, 0.0)], 0.21, 3000.0)
    spring = between(rng, 0.23, 0.27)
    after = [
        (level(whip), 0.045, 0.62),
        (rattle(rng, 0.044, 9, 0.90), 0.07, 0.42),
        (answer(hoop_steel(rng, 0.45, 0.8), curves.strike_shape(0.0010), 0.6), 0.02, 0.36),
        (answer(hoop_steel(rng, 0.36, 1.2), curves.strike_shape(0.0012), 0.45), spring, 0.62),
        (answer(table(rng, 1.1), curves.strike_shape(0.004), 0.2), spring, 0.70),
        (rattle(rng, 0.034, 6, 0.86), spring + 0.012, 0.46),
    ]
    shown = [(35, 0), (200, 1), (900, 2), (3000, 1), (9000, -1), (15000, -5)]
    first = dense(press(shape(mix(hands), shown), "studio", 0.24, 2.2, 0.10, -44.0), 2.4)
    second = press(shape(mix(after), shown), "studio", 0.26, 1.2, 0.12, -44.0)
    return trim_tail(to_peak(mix([(first, 0.0, 1.0), (second, 0.0, 0.30)]), -1.0), -44.0, 0.12)


@recipe("shoe.squeak", 6)
def squeak(rng: np.random.Generator, take: int) -> Sound:
    """A rubber sole biting and slipping hundreds of times a second. The pitch bows up as the foot slows, then it grips."""
    seconds = (0.085, 0.13, 0.062, 0.11, 0.155, 0.075)[take % 6] * between(rng, 0.92, 1.08)
    base = (1750.0, 1320.0, 2150.0, 1560.0, 1180.0, 1900.0)[take % 6] * around(rng, 1.0, 0.04)
    count = samples(seconds)
    bow = curves.path([(0, 0.80), (seconds * 0.45, 1.0), (seconds * 0.8, 1.10), (seconds, 0.97)], seconds)
    glide = base * bow * curves.wander(rng, count, 90.0, 0.975, 1.025)
    turn = np.cumsum(glide) / RATE
    saw = np.zeros(count)
    for number in range(1, 9):
        strength = number**-0.75 * curves.wander(rng, count, 55.0, 0.35, 1.0)
        saw += np.where(glide * number < 16_000.0, np.sin(2.0 * np.pi * number * turn + number * number * 0.7), 0.0) * strength
    pushed = curves.path([(0, 0.0), (0.008, 0.45), (seconds * 0.7, 1.0), (seconds - 0.012, 0.85), (seconds, 0.0)], seconds) * curves.gusts(rng, count, 1.6, 30.0, 500.0)
    sole = sweep(saw * pushed, 2100.0 * bow, 0.9, BAND) + 0.5 * saw * pushed
    grit = snaps(rng, 26_000.0 * pushed, pushed, 3600.0, count, 0.9, 1.0, 2.8, 6.0, 0.0, 0.5)
    rubbed = excite(sheet(rng, 900.0, 9000.0, 160, 0.010, 0.003, -1.0, 5.0), grit)[:count]
    foot = answer(table(rng, 0.8), curves.strike_shape(0.006), 0.12)
    parts = [(level(sole), 0.0, 0.8), (level(rubbed), 0.0, 0.42), (foot, max(0.0, seconds - 0.020), 0.30)]
    return trim_tail(to_peak(high_pass(in_room(mix(parts), "studio", 0.2, 0.16), 110.0), -1.0), -42.0, 0.03)
