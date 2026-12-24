"""Paper in the hand and in the air: sails, flaps, rustles, page turns and the pop-up book opening."""

from __future__ import annotations

from typing import NamedTuple

import numpy as np

from .. import curves
from ..bodies import excite, sheet
from ..contacts import air, answer, card, level, table, touches, weight
from ..core import RATE, Sound, around, between, mix, pad_to, place, samples, to_peak, trim_tail
from ..filters import BAND, LOW, high_pass, shape, sweep
from ..grains import snaps
from ..rooms import in_room
from ..stocks import CARD, part
from ..takes import recipe
from .slaps import press, soft_pat


class Crease(NamedTuple):
    rate: float  # pops a second when the hand moves at full speed
    tail: float  # power law of their sizes, smaller is wilder
    largest: float
    pitch: float
    spread: float  # octaves between single pops
    low: float  # lowest pitch a facet answers
    ring: float  # seconds it rings
    facets: int  # how many differently shaped pieces take turns
    rub: float  # the steady brush of paper on paper under the pops
    rub_pitch: float
    rub_width: float
    gust: float


class Wind(NamedTuple):
    low: float  # pitch of slow air
    high: float  # pitch at full speed
    power: float  # loudness against speed
    steep: float  # how sharply it ends above its pitch
    edge: float  # the whistle of a thin edge
    edge_pitch: float
    gust: float


SHEET = Crease(3400, 1.42, 19, 13_400, 1.0, 350, 0.0023, 11, 0.60, 1800, 0.7, 5.2)
STIFF = Crease(1300, 1.42, 19, 7600, 1.0, 260, 0.0050, 9, 0.55, 1500, 0.7, 4.8)
SAIL = Wind(140, 720, 1.6, 0.6, 0.17, 2900, 1.4)


def finish(sound: Sound, wet: float = 0.2, floor: float = -46.0) -> Sound:
    return trim_tail(to_peak(high_pass(in_room(sound, "desk", wet), 45.0), -1.0), floor, 0.03)


def crumple(rng: np.random.Generator, busy: Sound, crease: Crease = SHEET) -> Sound:
    """
    Creases snapping through one by one over the soft brush of paper on paper. Every snap is a small stiff facet, so each lands on one of
    several differently shaped sheets. `busy` is how much the hand moves, 0 to 1 over time.
    """
    count = len(busy)
    uneven = curves.gusts(rng, count, crease.gust, 4.0, 60.0)
    pops = np.zeros(count)
    for _ in range(crease.facets):
        facet = sheet(rng, crease.low * around(rng, 1.0, 0.9), 12_000.0, 46, crease.ring * around(rng, 1.0, 0.5), 0.0028, 0.0, 9.0)
        rate = crease.rate / crease.facets * busy * uneven
        hits = snaps(rng, rate, busy**0.5, crease.pitch * around(rng, 1.0, 0.7), count, crease.spread, 0.45, crease.tail, crease.largest, 0.0, 1.0)
        pops += excite(facet, hits)[:count] + 0.8 * hits
    brush = rng.standard_normal(count) * busy * curves.gusts(rng, count, 1.2, 6.0, 200.0)
    rubbed = sweep(brush, crease.rub_pitch * curves.wander(rng, count, 8.0, 0.75, 1.3), crease.rub_width, BAND)
    top = np.sort(np.abs(pops))[-max(1, count // 200)] + 1e-9
    return pops / top + crease.rub * 0.12 * rubbed / (float(np.std(rubbed)) + 1e-9)


def rush(rng: np.random.Generator, speed: Sound, wind: Wind = SAIL) -> Sound:
    """Air torn by a moving sheet. Pitch follows the speed, strength follows a power of it, and it falls off steeply above its pitch."""
    count = len(speed)
    pitch = (wind.low + (wind.high - wind.low) * speed**1.3) * curves.wander(rng, count, 22.0, 0.8, 1.25)
    noise = rng.standard_normal(count)
    torn = sweep(sweep(noise, pitch, 0.6, BAND), pitch * 2.2, wind.steep, LOW) / np.sqrt(pitch)
    edge = sweep(rng.standard_normal(count), wind.edge_pitch * (0.6 + 0.4 * speed), 0.55, BAND) * speed
    out = torn / (float(np.std(torn)) + 1e-9) + wind.edge * edge / (float(np.std(edge)) + 1e-9)
    return out * speed**wind.power * curves.gusts(rng, count, wind.gust, 12.0, 260.0)


@recipe("paper.whoosh", 5)
def whoosh(rng: np.random.Generator, take: int, wind: Wind = SAIL, flutter_by: float = 0.5) -> Sound:
    """A cut-out sailing past: it speeds up, tumbles once or twice, and is gone. Loudest at six tenths of the way."""
    seconds = (0.40, 0.46, 0.37, 0.50, 0.43)[take % 5]
    count = samples(seconds)
    speed = curves.path([(0.0, 0.0), (seconds * 0.25, 0.42), (seconds * 0.60, 1.0), (seconds * 0.82, 0.55), (seconds, 0.0)], seconds)
    turns = np.cumsum(np.linspace(4.0, 9.0, count) * around(rng, 1.0, 0.25)) / RATE
    tumble = 0.5 - 0.5 * np.cos(2.0 * np.pi * (turns + rng.uniform(0, 1)))
    gust = rush(rng, speed * (1.0 - flutter_by * (1.0 - tumble)), wind)
    flex = crumple(rng, np.clip(speed * tumble**3, 0, 1), STIFF)
    return finish(level(gust) + 0.10 * flex, 0.12, -40.0)


@recipe("paper.flutter", 4)
def flutter(rng: np.random.Generator, take: int) -> Sound:
    """A loose sheet let go: it beats the air a few uneven times, cracking over at the end of each beat, and settles."""
    beats = (6, 5, 7, 6)[take % 4]
    knots = [(0.0, 0.0)]
    at = 0.0
    for number in range(beats):
        long = between(rng, 0.046, 0.082) * 1.06**number
        strength = 0.87**number * between(rng, 0.5, 1.0)
        knots += [(at + long * between(rng, 0.35, 0.6), strength), (at + long * 0.97, strength * between(rng, 0.05, 0.3))]
        at += long
    seconds = at + 0.02
    beat = curves.path(knots + [(seconds, 0.0)], seconds)
    turning = np.maximum(0.0, -np.gradient(beat)) * RATE / 30.0
    creases = crumple(rng, np.clip(turning, 0.0, 1.0) + 0.25 * beat, SHEET._replace(rate=2600.0, rub=1.1))
    beaten = rush(rng, beat, SAIL._replace(low=200.0, high=900.0, power=1.3, edge=0.35, edge_pitch=3800.0))
    return finish(0.62 * level(beaten) + 0.55 * creases, 0.2, -42.0)


@recipe("paper.rustle", 6)
def rustle(rng: np.random.Generator, take: int, crease: Crease = SHEET) -> Sound:
    """A sheet shifting under a hand."""
    seconds = between(rng, 0.22, 0.40)
    count = samples(seconds)
    busy = curves.swell(count, seconds * 0.15, seconds * 0.35, seconds * 0.5) * curves.wander(rng, count, 9.0, 0.4, 1.0)
    return finish(crumple(rng, busy, crease))


@recipe("paper.page", 4)
def page(rng: np.random.Generator, take: int) -> Sound:
    """A big magazine page: a thumb flicks the corner up, the sheet swings over with its belly of air, and claps down flat."""
    seconds = between(rng, 0.68, 0.76)
    after = 0.16
    lift = between(rng, 0.16, 0.22)
    pulled = [(0, 0.0), (0.014, 1.0), (0.07, 0.62), (lift, 0.24), (seconds * 0.55, 0.16), (seconds * 0.86, 0.46), (seconds, 0.72), (seconds + 0.02, 0.2), (seconds + after, 0.0)]
    slide = curves.path(pulled, seconds + after)
    count = len(slide)
    swing = curves.path([(0, 0.0), (lift, 0.15), (seconds * 0.8, 0.85), (seconds, 1.0), (seconds + 0.03, 0.3), (seconds + after, 0.0)], seconds + after)
    brush = part(rng, slide, CARD._replace(rate=30_000.0, pitch=7200.0, tail=3.0, largest=7.0, strip=0.10, gust=1.6, slowest=14.0, low=700.0), 0.05)
    clap = touches(rng, 0.0045, 90.0, 5200.0, 0.85)
    parts = [
        (brush / (float(np.std(brush[: samples(0.1)])) + 1e-9), 0.0, 0.085),
        (crumple(rng, np.clip(slide, 0, 1), STIFF._replace(largest=7.0)), 0.0, 0.10),
        (level(rush(rng, swing, SAIL._replace(low=160.0, high=820.0, edge=0.25))), 0.0, 0.20),
        (answer(card(rng, 1.3), clap, 0.06), seconds, 0.85),
        (level(clap), seconds, 0.40),
        (level(air(rng, 0.050, 700.0)), seconds, 0.45),
        (level(soft_pat(rng, 1.1)), seconds + 0.002, 0.34),
    ]
    return finish(mix(parts)[:count], 0.2, -44.0)


def flap_over(rng: np.random.Generator, size: float) -> Sound:
    """A stiff printed flap reaching the end of its hinge: knock, air, and the desk under the book."""
    return mix([
        (answer(card(rng, 0.8 / size**0.3), touches(rng, 0.004, 60.0, 3000.0, 0.7), 0.06), 0.0, 0.9),
        (answer(table(rng, size), curves.strike_shape(0.005), 0.22), 0.0, 0.9),
        (level(air(rng, 0.035 * size, 520.0)), 0.0, 0.6),
        (weight(66.0 / size**0.4, 0.2, 2.2, 0.012), 0.0, 0.34 * size),
    ])


@recipe("paper.unfold", 3)
def unfold(rng: np.random.Generator, take: int) -> Sound:
    """
    A pop-up book opening in one breath. Accents at 0.12 (the cover lifts), 0.55 (two flaps swing out) and 0.95 seconds (the back wall stands
    up), which are the moments of the opening in the world's own timetable.
    """
    seconds = 1.0
    count = samples(seconds)
    lift = curves.path([(0, 0), (0.08, 0.45), (0.3, 0.75), (0.53, 0.45), (0.92, 1.0), (seconds, 0.0)], seconds)
    out = 0.20 * level(rush(rng, lift, SAIL._replace(low=90.0, high=480.0, edge=0.10)))
    creak = part(rng, np.clip(lift * curves.wander(rng, count, 7.0, 0.1, 1.0), 0, 1), CARD._replace(pitch=2800.0, rate=1600.0, tail=1.35, body=1.2), 0.18)
    out += 0.16 * level(creak) + 0.16 * crumple(rng, np.clip(lift**2, 0, 1), STIFF._replace(low=240.0, ring=0.03))
    out = pad_to(out, samples(1.2))
    for at, size, loud in ((0.12, 0.7, 0.34), (0.55, 0.95, 0.55), (0.592, 0.85, 0.42), (0.95, 1.6, 1.0)):
        out = place(out, level(flap_over(rng, size)), at + rng.uniform(-0.003, 0.003), loud)
    return press(shape(out, [(40, 0), (250, 1), (4000, 0), (12000, -1)]), "desk", 0.2, 1.2, 0.05)
