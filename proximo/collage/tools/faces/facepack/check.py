"""Checks the finished pack the way the game will read it. Finds faults, changes nothing."""

import re
from multiprocessing import get_context
from typing import Dict, List, Sequence, Tuple

import cv2
import numpy as np

from .matte import fill_hidden
from .outline import BARE_NECK, BORDER, decode
from .paths import OUTPUT_DIR, Player, load_photo_notes

HEX = re.compile(r"^#[0-9a-f]{6}$")
OUTLINE_POINTS = (22, 40)
LARGEST_FILE = 40_000
LARGEST_FULL_FILE = 90_000  # photos listed in photos.json, which keep their full size
DEEPEST_CUT = 0.45  # of the border's width: this far the scissors may cut into the neck
LOWEST_PIN = 0.5  # a neck point may lie this far below the picture, in face heights
WEBP_BLOCK = 16  # lossy WebP spreads the colour of an edge over its own block, never further
WEBP_NOISE = 8  # and leaves rounding noise of up to 5 of 255 in empty areas
PROCESSES = 8


def paper_mask(outline: str, width: int, height: int) -> np.ndarray:
    paper = np.zeros((height, width), np.uint8)
    corners = np.round(decode(outline, (width, height)) * 16).astype(np.int32)
    cv2.fillPoly(paper, [corners], 1, lineType=cv2.LINE_8, shift=4)
    return paper.astype(bool)


def hides_something(picture: np.ndarray) -> bool:
    """True if transparent pixels hold more than black or the soft run-on of the head's own colours."""
    block = np.ones((2 * WEBP_BLOCK + 1, 2 * WEBP_BLOCK + 1), np.uint8)
    far = cv2.dilate((picture[..., 3] > 0).astype(np.uint8), block) == 0
    colour = picture[..., :3].astype(np.int16)
    strange = np.abs(colour - fill_hidden(picture)[..., :3]).max(axis=-1)
    return bool((np.minimum(strange, colour.max(axis=-1))[far] > WEBP_NOISE).any())


def check_head(task: Tuple[str, Sequence[object], bool]) -> List[str]:
    """All faults of one head, in words."""
    name, item, full = task
    path = OUTPUT_DIR / f"{name}.webp"
    if not path.exists():
        return [f"{name}: picture is missing"]
    picture = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    numbers = [float(value) for value in item[:6]]  # type: ignore[arg-type]
    width, height, neck_x, neck_y, neck_width, face_height = numbers
    details: Dict[str, object] = item[9]  # type: ignore[assignment]
    faults = []
    if picture is None or picture.ndim != 3 or picture.shape != (int(height), int(width), 4):
        return [f"{name}: picture does not have the size in faces.json, or no transparency"]
    alpha = picture[..., 3]
    if hides_something(picture):
        faults.append("something hidden under transparent pixels")
    limit = LARGEST_FULL_FILE if full else LARGEST_FILE
    if path.stat().st_size > limit:
        faults.append(f"{path.stat().st_size} bytes, more than {limit}")
    corners = decode(str(item[8]), (int(width), int(height)))
    if not OUTLINE_POINTS[0] <= len(corners) <= OUTLINE_POINTS[1]:
        faults.append(f"{len(corners)} outline points")
    # The head lies on its paper as a whole. Beside the bare neck the scissors may cut a little into it,
    # and at the cut itself they trim whatever hangs lower.
    border, rows = BORDER * height, np.arange(int(height))[:, None]
    above_cut = min(neck_y, height) - rows
    paper = paper_mask(str(item[8]), int(width), int(height))
    deep = cv2.distanceTransform((~paper).astype(np.uint8), cv2.DIST_L2, 5) > DEEPEST_CUT * border
    whole = above_cut > 0.7 * neck_width + (BARE_NECK + 0.4) * border
    beside_neck = above_cut > 0.45 * neck_width + 1.3 * border
    outside = (alpha > 100) & ~paper & (whole | beside_neck & deep)
    if outside.sum() > 6:
        faults.append(f"{int(outside.sum())} pixels of the head outside its paper")
    if not (0 < neck_x < width and 0 < neck_y <= height + LOWEST_PIN * face_height and 0 < neck_width < width):
        faults.append("neck point too far from the picture")
    chin_y = float(details["chin"][1]) * height  # type: ignore[index]
    if not 0 < chin_y < neck_y + 0.15 * face_height:
        faults.append("chin is not above the neck")
    if item[7] is not None and not HEX.match(str(item[7])):
        faults.append(f"skin {item[7]!r} is not a colour")
    return [f"{name}: {fault}" for fault in faults]


def check_pack(players: List[Player], index: Dict[str, object]) -> List[str]:
    """Every fault in the pack. An empty list means the game can use it as it is."""
    items: Dict[str, Sequence[object]] = index["items"]  # type: ignore[assignment]
    missing: List[str] = index["missing"]  # type: ignore[assignment]
    faults = []
    if sorted([*items, *missing]) != sorted(player.player_id for player in players):
        faults.append("faces.json does not name every player exactly once")
    strays = {path.stem for path in OUTPUT_DIR.glob("*.webp")} - set(items)
    faults += [f"{name}: picture without a record" for name in sorted(strays)]
    looked_at = load_photo_notes()
    tasks = [(name, item, name in looked_at) for name, item in items.items()]
    with get_context("spawn").Pool(PROCESSES) as pool:
        for found in pool.imap(check_head, tasks, chunksize=16):
            faults += found
    return faults
