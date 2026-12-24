"""Which sounds travel together. The first two files are all the cover needs, the rest arrives while the player looks at it."""

from __future__ import annotations

from typing import Dict, NamedTuple, Tuple


class Bank(NamedTuple):
    rate: int
    quality: float
    """Variable bit rate setting of the encoder, 0 is best and largest."""
    sounds: Tuple[str, ...]


LOOPS = ("crowd.murmur", "band.crackle")

BANKS: Dict[str, Bank] = {
    "desk": Bank(48_000, 5.0, ("ui.tap", "ui.open", "ui.close", "ui.key", "ui.pick", "paper.unfold", "paper.page", "band.kick", "band.snare", "band.ghost", "band.hat", "band.scratch")),
    "tune": Bank(24_000, 4.5, ("band.piano", "band.bass", "band.crackle")),
    "table": Bank(
        48_000,
        5.0,
        (
            "paper.snip", "paper.whoosh", "paper.slap", "paper.slapBig", "floor.boom", "paper.tear", "paper.rip", "paper.flutter", "paper.rustle", "tape.pull",
            "tape.stick", "staple", "marker.short", "marker.long", "stamp", "sticker", "hint.drop", "peel", "ui.empty",
        ),
    ),
    "court": Bank(
        48_000,
        5.0,
        (
            "ball.bounce", "ball.rim", "ball.board", "ball.swish", "ball.slam", "shoe.squeak", "clock.tick", "clock.horn", "whistle", "camera.click",
            "confetti", "count.tick",
        ),
    ),
    "crowd": Bank(32_000, 5.5, ("crowd.murmur", "crowd.ooh", "crowd.aww", "crowd.cheer", "crowd.roar", "crowd.clap", "crowd.hey")),
    "band": Bank(32_000, 5.0, ("band.guitar", "band.horns", "band.wah", "band.conga", "band.rim", "band.open", "band.shaker", "band.crash", "band.riser")),
}
