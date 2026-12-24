"""Things put down hard: cut-outs, stamps, staples, stickers, tape, hint cards."""

from __future__ import annotations

import numpy as np

from .. import curves
from ..bodies import sheet, strike
from ..contacts import air, answer, card, level, steel, table, touches, weight
from ..core import Sound, around, between, fade, gain, mix, place, samples, to_peak, trim_tail
from ..filters import high_pass, level_out, low_pass, shape, warm
from ..grains import snaps
from ..rooms import in_room
from ..stocks import TAPE, loosen, part
from ..takes import recipe


def press(sound: Sound, room: str, wet: float, drive: float, tail: float = 0.03, floor: float = -48.0) -> Sound:
    """Room, a hard squeeze and a warm edge, so a hit reads as one heavy event."""
    out = in_room(sound, room, wet)
    out = level_out(to_peak(out), -14.0, 2.4, 0.003, 0.07)
    out = warm(to_peak(out) * drive, 1.0, 0.08)
    return trim_tail(to_peak(high_pass(out, 32.0), -1.0), floor, tail)


def slap(rng: np.random.Generator, size: float) -> Sound:
    """
    A card figure slapped flat onto a paper court. `size` 1 is a guess from far away, 2 is one that shakes the page. Contact is within two
    thousandths of a second of the start, so it lands on the frame it belongs to.
    """
    deep = around(rng, 84.0 / size**0.45, 0.06)
    contact = touches(rng, 0.0042 * size**0.5, 85.0 * size, around(rng, 4300.0, 0.15), 0.85)
    parts = [
        (weight(deep, 0.15 * size**0.7, 2.6, 0.011), 0.0008, 0.62 * size**0.4),
        (answer(table(rng, 0.62 + 0.22 * size), curves.strike_shape(0.0032), 0.24), 0.0, 1.25),
        (answer(table(rng, 0.8 + 0.3 * size), contact, 0.24), 0.0, 0.85),
        (answer(card(rng, 1.0 / size**0.3), contact, 0.06), 0.0, 0.80),
        (level(air(rng, 0.030 * size**0.4, around(rng, 820.0, 0.12))), 0.0006, 0.55),
        (level(contact), 0.0, 0.34),
        (level(air(rng, 0.013 * size**0.3, around(rng, 1900.0, 0.12), 0.0006, 0.6)), 0.0002, 0.42),
    ]
    again = between(rng, 0.028, 0.045)
    edge = touches(rng, 0.003, 26.0, 3600.0, 0.7)
    parts.append((answer(card(rng), edge, 0.04), again, 0.17))
    parts.append((answer(table(rng), edge, 0.12), again, 0.12))
    settle = loosen(rng, samples(0.16), 340.0, 3200.0)
    parts.append((level(settle), 0.05, 0.055))
    return shape(mix(parts), [(40, 0), (250, 0.5), (900, 1.0), (3000, 1.5), (8000, 1.0), (15000, -1.0)])


@recipe("paper.slap", 6)
def slap_small(rng: np.random.Generator, take: int) -> Sound:
    return press(slap(rng, around(rng, 1.05, 0.12)), "desk", 0.20, 1.5)


@recipe("paper.slapBig", 4)
def slap_big(rng: np.random.Generator, take: int) -> Sound:
    """The same card, thrown much harder: a second lower body and the whole desk moving."""
    hit = slap(rng, around(rng, 2.0, 0.08))
    hit = place(hit, weight(around(rng, 47.0, 0.05), 0.34, 3.2, 0.018, 2.4), 0.001, 0.52)
    hit = place(hit, level(air(rng, 0.055, 420.0)), 0.001, 0.4)
    return press(hit, "studio", 0.20, 2.0, 0.05, -46.0)


@recipe("stamp", 4)
def stamp(rng: np.random.Generator, take: int) -> Sound:
    """A rubber stamp in a wooden handle: soft contact, a deep knock, ink letting go a moment later."""
    soft = curves.strike_shape(around(rng, 0.0030, 0.1))
    handle = sheet(rng, 280.0, 3600.0, 60, 0.050, 0.010, -3.5, 4.0)
    ink = part(rng, curves.swell(samples(0.05), 0.012, 0.02, 0.018), TAPE._replace(pitch=5200.0, rate=9000.0), 0.02)
    parts = [
        (weight(around(rng, 96.0, 0.05), 0.12, 2.4, 0.009, 2.4), 0.0, 0.42),
        (answer(table(rng, 0.62), soft, 0.2), 0.0, 1.0),
        (level(strike(handle, 0.12, 0.0013, 0.3, rng)), 0.0008, 0.85),
        (level(touches(rng, 0.003, 60.0, 2600.0, 0.5)), 0.0004, 0.30),
        (level(air(rng, 0.016, 900.0, 0.0008, 0.6)), 0.0004, 0.30),
        (level(ink), between(rng, 0.085, 0.11), 0.075),
    ]
    return press(shape(mix(parts), [(40, 0), (1000, 0), (4000, -2), (12000, -5)]), "desk", 0.22, 1.7)


@recipe("staple", 4)
def staple(rng: np.random.Generator, take: int) -> Sound:
    """Ka-chunk: the arm goes down, the staple bites through card into the desk, the spring lets the arm jump back."""
    arm, spring = steel(rng, 620.0, 9500.0, 0.017, 6.0), steel(rng, 2100.0, 13_000.0, 0.015, 6.0)
    bite = touches(rng, 0.0022, 46.0, 4600.0, 0.9)
    knock = curves.strike_shape(0.0021)
    down, back = between(rng, 0.016, 0.021), between(rng, 0.088, 0.112)
    parts = [
        (answer(arm, curves.strike_shape(0.0007), 0.04), 0.0, 0.26),
        (answer(table(rng, 0.8), knock, 0.18), down, 1.0),
        (weight(92.0, 0.10, 2.0, 0.008, 2.0), down, 0.42),
        (answer(card(rng, 1.4), bite, 0.04), down, 0.62),
        (answer(arm, touches(rng, 0.0016, 14.0, 5200.0, 1.0), 0.05), down + 0.001, 0.70),
        (answer(spring, touches(rng, 0.004, 9.0, 6000.0, 1.0), 0.04), back, 0.26),
        (answer(arm, curves.strike_shape(0.0009), 0.04), back + 0.003, 0.24),
        (answer(table(rng, 0.6), knock, 0.1), back + 0.003, 0.16),
    ]
    return press(mix(parts), "desk", 0.20, 1.5)


@recipe("tape.stick", 5)
def tape_stick(rng: np.random.Generator, take: int) -> Sound:
    """A thumb pressing tape down and running along it."""
    run = between(rng, 0.075, 0.12)
    rub = part(rng, curves.reach(run, 0.8) ** 0.6, TAPE._replace(pitch=4200.0, rate=16_000.0, strip=0.2, body=0.8, low=500.0), 0.02)
    parts = [
        (answer(table(rng, 0.42), curves.strike_shape(0.0036), 0.09), 0.0, 0.75),
        (level(touches(rng, 0.0030, 55.0, 2800.0, 0.5)), 0.0003, 0.50),
        (level(air(rng, 0.012, 1300.0, 0.0008, 0.6)), 0.0003, 0.30),
        (level(rub), 0.012, 0.30),
    ]
    return press(shape(mix(parts), [(60, 0), (2000, 0), (9000, -1), (15000, -4)]), "desk", 0.18, 1.2, floor=-44.0)


@recipe("sticker", 4)
def sticker(rng: np.random.Generator, take: int) -> Sound:
    """Peeled off its sheet with a quick crackle, then thumbed on."""
    long = between(rng, 0.075, 0.105)
    peel = part(rng, curves.swell(samples(long), 0.02, long - 0.028, 0.008), TAPE, 0.09)
    pat = tape_stick(rng, take)
    return trim_tail(to_peak(mix([(in_room(level(peel), "desk", 0.18), 0.0, 0.40), (pat, long + 0.012, 1.0)]), -1.0), -46.0)


@recipe("hint.drop", 3)
def hint(rng: np.random.Generator, take: int) -> Sound:
    """A clipping slapped on the wall and pinned: a flat smack, then one staple."""
    smack = slap(rng, 1.35)
    pin = staple(rng, take)
    both = mix([(to_peak(smack), 0.0, 1.0), (pin, between(rng, 0.15, 0.18), gain(-4.5))])
    return press(fade(both, 0.0, 0.03), "desk", 0.12, 1.4)


def soft_pat(rng: np.random.Generator, size: float = 0.6) -> Sound:
    """The quietest contact: a page or a figure settling."""
    parts = [
        (answer(table(rng, size), curves.strike_shape(0.007), 0.12), 0.0, 0.7),
        (level(low_pass(touches(rng, 0.006, 40.0, 2600.0, 0.4), 6000.0)), 0.0, 0.5),
    ]
    return mix(parts)
