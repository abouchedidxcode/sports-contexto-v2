"""The list of every sound we bake. A maker is a function that builds one variation, `take` counts from 0."""

from __future__ import annotations

from typing import Callable, Dict, NamedTuple, Optional, Tuple

import numpy as np

from .core import Sound, rng_for

Maker = Callable[[np.random.Generator, int], Sound]


class Recipe(NamedTuple):
    make: Maker
    takes: int
    notes: Optional[Tuple[int, ...]]
    """For an instrument: the pitch of every take, as a note number."""


RECIPES: Dict[str, Recipe] = {}


def recipe(name: str, takes: int = 1, notes: Optional[Tuple[int, ...]] = None) -> Callable[[Maker], Maker]:
    """Register a maker under a name. Every take gets its own repeatable randomness. An instrument has one take for each of its `notes`."""

    def register(make: Maker) -> Maker:
        if name in RECIPES:
            raise ValueError(f"two recipes are called {name}")
        RECIPES[name] = Recipe(make, len(notes) if notes else takes, notes)
        return make

    return register


def bake(name: str, take: int) -> Sound:
    return RECIPES[name].make(rng_for("proximo", name, take), take)
