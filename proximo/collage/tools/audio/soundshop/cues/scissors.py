"""Scissors through card: two steel blades, a crunch that gets higher as they close, and the click at the end."""

from __future__ import annotations

from typing import NamedTuple

import numpy as np

from .. import curves
from ..bodies import excite, sheet
from ..contacts import answer, level, touches
from ..core import Sound, between, mix, samples, to_peak, trim_tail
from ..filters import high_pass
from ..grains import snaps
from ..rooms import in_room
from ..takes import recipe


class Shears(NamedTuple):
    pitch: float  # fibres, in hertz, half way through the cut
    rise: float  # how much higher the crunch is at the tips
    rate: float  # fibres a second
    tail: float  # power law of their sizes
    largest: float
    gust: float  # unevenness of the bite, dB per octave of time
    paper_low: float  # lowest pitch of the card
    paper_ring: float
    steel_low: float  # lowest pitch of the blades
    steel_ring: float
    steel_tilt: float
    crunch: float
    paper: float
    song: float  # blades sung to by the crunch
    click: float
    click_time: float
    click_pitch: float
    slide: float  # opening again, against the click
    slide_pitch: float
    slide_time: float
    slide_gap: float  # seconds between the click and the opening
    wet: float


SHEARS = Shears(10_700, 1.0, 8000, 1.85, 9, 2.3, 1400, 0.021, 3900, 0.03, 0.3, 0.5, 1.15, 0.05, 3.0, 0.0004, 5900, 0.34, 7000, 0.062, 0.066, 0.2)


def close(rng: np.random.Generator, seconds: float, shears: Shears, steel: "object") -> Sound:
    """The cut itself. Fibres snap in small clusters as the blades bite, and the bite point runs toward the tips."""
    count = samples(seconds)
    share = np.linspace(0.0, 1.0, count)
    speed = curves.swell(count, seconds * 0.3, seconds * 0.66, seconds * 0.04) * (0.25 + 0.75 * share**1.4)
    uneven = curves.gusts(rng, count, shears.gust, 24.0, 600.0)
    pitch = shears.pitch * (1.0 - shears.rise / 2 + shears.rise * share)
    crunch = snaps(rng, shears.rate * speed, speed * uneven, pitch, count, 0.9, 1.0, shears.tail, shears.largest, 0.15, 0.8)
    paper = excite(sheet(rng, shears.paper_low, 14_000.0, 260, shears.paper_ring, 0.0035, 0.8, 6.0), crunch)[:count]
    sung = excite(steel, crunch)[:count]
    layers = [(crunch, shears.crunch), (paper, shears.paper), (sung, shears.song)]
    return np.sum([layer * share_of / (float(np.std(layer)) + 1e-9) for layer, share_of in layers], axis=0)


def snip(rng: np.random.Generator, seconds: float, shears: Shears = SHEARS) -> Sound:
    steel = sheet(rng, shears.steel_low, 15_500.0, 160, shears.steel_ring, shears.steel_ring * 0.4, shears.steel_tilt, 5.0)
    cut = close(rng, seconds, shears, steel)
    grip = answer(sheet(rng, 190.0, 1500.0, 30, 0.04, 0.02, -2.0, 4.0), curves.strike_shape(0.0016), 0.05)
    away = shears.slide_time * between(rng, 0.85, 1.15)
    scrape = curves.reach(away, 0.8) ** 0.7
    slide = snaps(rng, 22_000.0 * scrape, scrape * curves.gusts(rng, len(scrape), 1.8, 20.0, 500.0), shears.slide_pitch, len(scrape), 0.8, 1.2, 2.6, 8.0, 0.0, 0.5)
    bite = touches(rng, shears.click_time, 18.0, shears.click_pitch, 1.0)
    parts = [
        (cut / 4.2, 0.0, 0.62),
        (level(bite), seconds - 0.002, 0.5 * shears.click),
        (answer(steel, bite, 0.10), seconds - 0.002, 0.7 * shears.click),
        (grip, seconds - 0.001, 0.22),
        (slide / (5.0 * float(np.std(slide)) + 1e-9), seconds + shears.slide_gap * between(rng, 0.9, 1.1), shears.slide),
    ]
    return high_pass(in_room(mix(parts), "desk", shears.wet), 90.0)


@recipe("paper.snip", 7)
def snips(rng: np.random.Generator, take: int) -> Sound:
    """One bite. The click comes about a twentieth of a second after the start."""
    seconds = (0.046, 0.054, 0.040, 0.060, 0.050, 0.043, 0.057)[take % 7]
    return trim_tail(to_peak(snip(rng, seconds)), -46.0)
