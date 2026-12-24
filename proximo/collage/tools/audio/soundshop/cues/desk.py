"""Small things on the desk: taps, keys, the clock, the counter, the camera, a pinch of confetti."""

from __future__ import annotations

import numpy as np

from .. import curves
from ..bodies import excite, sheet, strike
from ..contacts import air, answer, card, level, steel, table, touches
from ..core import RATE, Sound, around, between, mix, pad_to, place, samples, silence, to_peak, trim_tail
from ..filters import high_pass, shape, sweep
from ..grains import snaps
from ..rooms import in_room
from ..stocks import MAGAZINE, TAPE, part
from ..takes import recipe
from .scissors import snip


def finish(sound: Sound, wet: float = 0.14, floor: float = -44.0, tail: float = 0.015) -> Sound:
    return trim_tail(to_peak(high_pass(in_room(sound, "desk", wet), 70.0), -1.0), floor, tail)


def tick(rng: np.random.Generator, pitch: float, size: float, spread: float = 0.0012) -> Sound:
    """A fingertip on card: a small dry knock with a paper edge."""
    contact = touches(rng, spread, 14.0, pitch, 0.7)
    return mix([
        (answer(card(rng, 1.5 / size**0.5), contact, 0.04), 0.0, 0.8),
        (answer(table(rng, 0.40 * size), curves.strike_shape(0.0019), 0.07), 0.0, 0.75),
        (level(contact), 0.0, 0.25),
    ])


@recipe("ui.tap", 4)
def tap(rng: np.random.Generator, take: int) -> Sound:
    return finish(tick(rng, around(rng, 3000.0, 0.1), 1.0))


@recipe("ui.key", 6)
def key(rng: np.random.Generator, take: int) -> Sound:
    """A letter stamp on newsprint, tiny. Many of these follow each other, so each one is short and a little different."""
    contact = touches(rng, 0.0009, 9.0, around(rng, 3800.0, 0.2), 0.8)
    parts = [
        (answer(card(rng, around(rng, 1.9, 0.2)), contact, 0.03), 0.0, 0.8),
        (answer(table(rng, around(rng, 0.30, 0.2)), curves.strike_shape(0.0015), 0.045), 0.0, 0.6),
    ]
    return finish(mix(parts), 0.1, -40.0, 0.008)


def slide(rng: np.random.Generator, seconds: float, up: bool) -> Sound:
    """A sheet pushed along the desk, away or back."""
    speed = curves.reach(seconds, 0.75 if up else 1.35) ** 0.7
    stock = MAGAZINE._replace(rate=20_000.0, tail=3.0, largest=6.0, strip=0.2, gust=1.1, pitch=5200.0)
    rub = part(rng, speed, stock, 0.04)
    pitch = np.linspace(0.75, 1.3, len(rub)) if up else np.linspace(1.3, 0.75, len(rub))
    return level(sweep(rub, 1900.0 * pitch, 0.5) + 0.35 * rub)


@recipe("ui.open", 3)
def opened(rng: np.random.Generator, take: int) -> Sound:
    long = between(rng, 0.14, 0.17)
    return finish(mix([(slide(rng, long, True), 0.0, 0.55), (tick(rng, 3200.0, 1.1), long - 0.012, 0.8)]))


@recipe("ui.close", 3)
def closed(rng: np.random.Generator, take: int) -> Sound:
    long = between(rng, 0.12, 0.15)
    return finish(mix([(slide(rng, long, False), 0.0, 0.50), (tick(rng, 2300.0, 1.5, 0.002), long - 0.014, 0.8)]))


@recipe("ui.pick", 3)
def pick(rng: np.random.Generator, take: int) -> Sound:
    """A name chosen: a press, and the scissors already closing."""
    cut = snip(rng, 0.036)
    return finish(mix([(tick(rng, 3400.0, 1.2), 0.0, 1.0), (level(cut), 0.026, 0.42)]))


@recipe("ui.empty", 3)
def empty(rng: np.random.Generator, take: int) -> Sound:
    """Nothing under that name: two soft brushes of an empty page, a shrug in paper."""
    first, second = slide(rng, 0.085, True), slide(rng, 0.11, False)
    return finish(mix([(first, 0.0, 0.7), (second, 0.125, 1.0), (tick(rng, 1800.0, 1.4, 0.003), 0.215, 0.28)]), 0.14, -40.0)


@recipe("clock.tick", 4)
def clock_tick(rng: np.random.Generator, take: int) -> Sound:
    """A wooden game clock: tick, tock, tick, tock."""
    high = take % 2 == 0
    pitch = around(rng, 1.0, 0.02) * (1.0 if high else 0.82)
    block = sheet(rng, 780.0 * pitch, 5200.0 * pitch, 46, 0.034, 0.008, -2.4, 4.0)
    parts = [
        (level(strike(block, 0.09, 0.0007, 0.2, rng)), 0.0, 1.0),
        (answer(table(rng, 0.5), curves.strike_shape(0.0016), 0.06), 0.0, 0.42),
        (answer(steel(rng, 3000.0, 11_000.0, 0.012), touches(rng, 0.0006, 5.0, 6500.0, 0.9), 0.02), 0.0, 0.16),
    ]
    return finish(mix(parts), 0.16, -42.0)


@recipe("clock.horn", 2)
def horn(rng: np.random.Generator, take: int) -> Sound:
    """
    An arena horn that is glad to see you: three brass reeds in a major chord, a scoop up at the start, a warm round top and a soft end.
    Baked in C, the engine tunes it to the round.
    """
    seconds = (0.92, 0.70)[take % 2]
    count = samples(seconds + 0.25)
    time = np.arange(count) / RATE
    loud = curves.swell(count, 0.022, seconds - 0.10, 0.20) * (0.86 + 0.14 * np.exp(-time / 0.09))
    scoop = 2.0 ** ((-0.9 * np.exp(-time / 0.030) - 0.45 * np.clip((time - seconds + 0.04) / 0.18, 0.0, 1.0)) / 12.0)
    out = np.zeros(count)
    for hertz, share in ((130.81, 0.50), (261.63, 1.0), (329.63, 0.85), (392.0, 0.72), (523.25, 0.25)):
        for apart in (-1.0, 1.0):
            pitch = hertz * scoop * 2.0 ** (apart * between(rng, 2.0, 6.0) / 1200.0) * curves.wander(rng, count, 6.0, 0.9985, 1.0015)
            turn = 2.0 * np.pi * np.cumsum(pitch) / RATE + rng.uniform(0.0, 6.28)
            reed = np.sum([np.sin(turn * number) / number**0.95 for number in range(1, 17) if hertz * number < 9000.0], axis=0)
            out += share * np.tanh(1.25 * reed)
    breath = sweep(rng.standard_normal(count), 1500.0, 0.6) * 0.10
    bright = shape((out / 4.0 + breath) * loud, [(80, -4), (200, 0), (700, 2), (1500, 3), (2600, 0), (4500, -9), (9000, -22)])
    return trim_tail(to_peak(high_pass(in_room(bright, "gym", 0.12, 0.35), 75.0), -1.0), -40.0, 0.08)


@recipe("whistle", 3)
def whistle(rng: np.random.Generator, take: int) -> Sound:
    """The referee's pea whistle, short, from the other side of the court."""
    seconds = (0.30, 0.20, 0.38)[take % 3]
    count = samples(seconds + 0.06)
    loud = curves.swell(count, 0.012, seconds - 0.05, 0.05)
    pea = 0.5 + 0.5 * np.sin(2.0 * np.pi * np.cumsum(curves.wander(rng, count, 9.0, 30.0, 44.0)) / RATE)
    out = np.zeros(count)
    for hertz, share in ((2620.0, 1.0), (2960.0, 0.85)):
        turn = 2.0 * np.pi * np.cumsum(hertz * (1.0 + 0.010 * pea) * curves.wander(rng, count, 14.0, 0.995, 1.005)) / RATE
        out += share * (np.sin(turn) + 0.10 * np.sin(2.0 * turn))
    out = out * (0.42 + 0.58 * pea) + 0.35 * sweep(rng.standard_normal(count), 3000.0, 1.1)
    return trim_tail(to_peak(high_pass(in_room(shape(out * loud, [(500, 0), (3000, 0), (6000, -6), (12_000, -14)]), "studio", 0.25, 0.25), 300.0), -1.0), -42.0)


@recipe("camera.click", 4)
def camera(rng: np.random.Generator, take: int) -> Sound:
    """A press camera of the time: mirror up, curtain, mirror down, and the little motor winding the film on."""
    mirror, curtain = steel(rng, 420.0, 7000.0, 0.018, 6.0), steel(rng, 1500.0, 12_000.0, 0.010, 6.0)
    long = between(rng, 0.13, 0.17)
    count = samples(long)
    speed = curves.path([(0, 0.0), (0.02, 1.0), (long - 0.03, 0.92), (long, 0.0)], long)
    teeth = np.sin(2.0 * np.pi * np.cumsum(around(rng, 305.0, 0.05) * (0.72 + 0.28 * speed)) / RATE)
    pulses = np.maximum(0.0, teeth) ** 9 * speed * (1.0 + 0.4 * rng.standard_normal(count))
    winding = high_pass(excite(sheet(rng, 1100.0, 9500.0, 160, 0.008, 0.003, -0.5, 6.0), pulses + 0.08 * rng.standard_normal(count) * speed, 0.02), 900.0)
    parts = [
        (answer(mirror, touches(rng, 0.0012, 16.0, 3600.0, 0.9), 0.05), 0.0, 1.0),
        (answer(table(rng, 0.42), curves.strike_shape(0.0022), 0.05), 0.0, 0.5),
        (answer(curtain, touches(rng, 0.0008, 12.0, 6500.0, 1.0), 0.03), 0.020, 0.50),
        (answer(mirror, touches(rng, 0.0016, 16.0, 3000.0, 0.9), 0.05), 0.047, 0.75),
        (level(winding), 0.062, 0.34),
        (answer(mirror, touches(rng, 0.0008, 6.0, 4200.0, 0.9), 0.03), 0.062 + long, 0.22),
    ]
    return finish(mix(parts), 0.16, -42.0)


@recipe("confetti", 3)
def confetti(rng: np.random.Generator, take: int) -> Sound:
    """A cardboard tube popping, then a hundred scraps of paper coming down one by one."""
    seconds = 1.25
    count = samples(seconds)
    falling = curves.path([(0, 0.0), (0.05, 0.7), (0.22, 1.0), (seconds, 0.0)], seconds)
    scraps = silence(seconds)
    at = 0.04
    while at < seconds - 0.05:
        strength = float(falling[min(count - 1, int(at * RATE))])
        flake = answer(card(rng, around(rng, 2.6, 0.5)), touches(rng, 0.0012, 5.0, around(rng, 5200.0, 0.4), 0.8), 0.02)
        scraps = place(scraps, flake, at, strength * between(rng, 0.06, 0.26))
        at += rng.exponential(1.0 / (30.0 + 170.0 * strength))
    pop = mix([
        (level(air(rng, 0.022, 900.0, 0.0006, 0.6)), 0.0, 1.0),
        (answer(sheet(rng, 240.0, 3000.0, 50, 0.05, 0.012, -2.0, 4.0), curves.strike_shape(0.0009), 0.06), 0.0, 0.8),
        (level(touches(rng, 0.003, 60.0, 3600.0, 0.8)), 0.0, 0.5),
    ])
    whisper = sweep(rng.standard_normal(count) * falling**2, 5200.0, 0.6) * 0.03
    return finish(mix([(pop, 0.0, 0.8), (pad_to(scraps, count) + whisper, 0.0, 1.0)]), 0.18, -44.0, 0.05)


@recipe("count.tick", 5)
def count_tick(rng: np.random.Generator, take: int) -> Sound:
    """One leaf of a flip scoreboard falling over."""
    leaf = sheet(rng, around(rng, 620.0, 0.1), 7800.0, 70, 0.022, 0.005, -0.8, 5.0)
    parts = [
        (level(air(rng, 0.006, 2400.0, 0.002, 0.6)), 0.0, 0.18),
        (answer(leaf, touches(rng, 0.0010, 9.0, 4000.0, 0.9), 0.03), 0.010, 1.0),
        (answer(table(rng, 0.34), curves.strike_shape(0.0016), 0.05), 0.010, 0.5),
    ]
    return finish(mix(parts), 0.12, -40.0, 0.008)


@recipe("peel", 3)
def peel(rng: np.random.Generator, take: int) -> Sound:
    """A corner lifted off slowly, for a player who is let go."""
    long = between(rng, 0.42, 0.55)
    speed = curves.path([(0, 0.0), (0.05, 0.5), (long * 0.7, 0.75), (long, 0.0)], long) * curves.wander(rng, samples(long), 12.0, 0.4, 1.0)
    return finish(level(part(rng, speed, TAPE._replace(pitch=6500.0, rate=9000.0, strip=0.5), 0.12)), 0.18, -42.0, 0.03)
