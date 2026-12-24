"""Paper coming apart: short tears, long rips with fibre in them, tape pulled off a roll."""

from __future__ import annotations

import numpy as np

from .. import curves
from ..core import Sound, around, between, pad_to, place, samples, to_peak, trim_tail
from ..filters import high_pass, shape
from ..rooms import in_room
from ..stocks import BLACK_SHEET, MAGAZINE, TAPE, loosen, part
from ..takes import recipe


def pull(rng: np.random.Generator, seconds: float, start: float = 0.012, stop: float = 0.022, calm: float = 0.35, turns: float = 11.0) -> Sound:
    """Speed of two hands pulling: it lets go at once, never runs evenly, and ends the moment the sheet is apart."""
    count = samples(seconds)
    body = curves.swell(count, start, max(0.0, seconds - start - stop), stop)
    lean = curves.path([(0, 0.8), (seconds * between(rng, 0.3, 0.8), 1.0), (seconds, 0.85)], seconds)
    return body * curves.wander(rng, count, turns, 1.0 - calm, 1.0) * lean


def finish(sound: Sound, room: str = "desk", wet: float = 0.22) -> Sound:
    return trim_tail(to_peak(high_pass(in_room(sound, room, wet), 45.0), -1.0), -50.0, 0.03)


@recipe("paper.tear", 5)
def tear(rng: np.random.Generator, take: int) -> Sound:
    """One quick pull."""
    seconds = between(rng, 0.24, 0.36)
    pulled = part(rng, pull(rng, seconds), MAGAZINE, between(rng, 0.08, 0.14), around(rng, 1.0, 0.2))
    out = place(pad_to(pulled, samples(seconds + 0.2)), loosen(rng, samples(0.2), 260.0), seconds - 0.03, 0.02)
    return finish(shape(out, [(60, 0), (5000, 0), (10000, 2.2), (15000, 4.5)]))


@recipe("paper.rip", 4)
def rip(rng: np.random.Generator, take: int) -> Sound:
    """Black paper torn off in strips: one to three pulls that run into each other, the last one the hardest."""
    seconds = between(rng, 0.80, 0.94)
    pulls = (2, 1, 3, 2)[take % 4]
    edges = np.linspace(0.0, seconds, pulls + 1) * np.linspace(0.92, 1.0, pulls + 1)
    speed = np.zeros(samples(seconds))
    for number in range(pulls):
        long = (edges[number + 1] - edges[number]) * (1.1 if number < pulls - 1 else 1.0)
        force = between(rng, 0.72, 0.86) if number < pulls - 1 else 1.0
        speed = place(speed, pull(rng, long, 0.03, 0.04, 0.5, 2.4) * force, edges[number])[: samples(seconds)]
    pulled = part(rng, np.minimum(speed, 1.0), BLACK_SHEET, between(rng, 0.09, 0.16), around(rng, 1.0, 0.2))
    out = place(pad_to(pulled, samples(seconds + 0.3)), loosen(rng, samples(0.3), 200.0), seconds - 0.04, 0.025)
    return finish(shape(out, [(60, 3), (220, 3), (500, 0), (5000, 0), (10000, 1.0), (15000, 2.0)]), wet=0.28)


@recipe("tape.pull", 4)
def tape(rng: np.random.Generator, take: int) -> Sound:
    """Masking tape off the roll: the hiss of glue letting go, the strip getting longer and lower, then torn off."""
    seconds = between(rng, 0.46, 0.62)
    speed = pull(rng, seconds, 0.05, 0.03, 0.48, 8.0) * curves.path([(0, 0.55), (seconds * 0.55, 1.0), (seconds, 0.9)], seconds)
    pulled = part(rng, speed, TAPE, between(rng, 0.24, 0.32))
    snap_at = seconds + between(rng, 0.0, 0.02)
    snap = part(rng, pull(rng, between(rng, 0.055, 0.085), 0.004, 0.012, 0.2), MAGAZINE, 0.03, 1.4)
    out = place(pad_to(pulled, samples(snap_at + 0.2)), snap, snap_at, 1.5)
    return finish(shape(out, [(60, -6), (300, -3), (1200, 0), (15000, 0)]), wet=0.18)
