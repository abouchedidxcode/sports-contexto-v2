"""Checks the finished pack the way the game will read it. Finds faults, changes nothing."""

import re
from multiprocessing import get_context
from typing import Dict, List, Sequence, Tuple

import cv2
import numpy as np

from .outline import BORDER, decode
from .pack import SIZE_GOAL
from .paths import OUTPUT_DIR, Player

HEX = re.compile(r"^#[0-9a-f]{6}$")
OUTLINE_POINTS = (22, 40)
LARGEST_FILE = 40_000
WEBP_BLOCK = 16  # lossy WebP spreads the colour of an edge over its own block, never further
WEBP_NOISE = 8  # and leaves rounding noise of up to 4 of 255 in empty areas
PROCESSES = 8


def paper_mask(outline: str, width: int, height: int) -> np.ndarray:
    paper = np.zeros((height, width), np.uint8)
    corners = np.round(decode(outline, (width, height)) * 16).astype(np.int32)
    cv2.fillPoly(paper, [corners], 1, lineType=cv2.LINE_8, shift=4)
    return paper.astype(bool)


def check_head(task: Tuple[str, Sequence[object]]) -> List[str]:
    """All faults of one head, in words."""
    name, item = task
    path = OUTPUT_DIR / f"{name}.webp"
    if not path.exists():
        return [f"{name}: picture is missing"]
    picture = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    width, height, neck_x, neck_y, neck_width, face_height = (float(value) for value in item[:6])  # type: ignore[arg-type]
    details: Dict[str, object] = item[9]  # type: ignore[assignment]
    faults = []
    if picture is None or picture.ndim != 3 or picture.shape != (int(height), int(width), 4):
        return [f"{name}: picture does not have the size in faces.json, or no transparency"]
    alpha = picture[..., 3]
    near = cv2.dilate((alpha > 0).astype(np.uint8), np.ones((2 * WEBP_BLOCK + 1, 2 * WEBP_BLOCK + 1), np.uint8))
    if (picture[near == 0] > WEBP_NOISE).any():
        faults.append("colour hidden under transparent pixels")
    if path.stat().st_size > LARGEST_FILE:
        faults.append(f"{path.stat().st_size} bytes, goal is {SIZE_GOAL}")
    corners = decode(str(item[8]), (int(width), int(height)))
    if not OUTLINE_POINTS[0] <= len(corners) <= OUTLINE_POINTS[1]:
        faults.append(f"{len(corners)} outline points")
    # Above the neck nothing of the head may stick out of its paper. Next to the cut the neck may.
    head_rows = np.arange(int(height))[:, None] < neck_y - 0.45 * neck_width - 1.3 * BORDER * height
    outside = (alpha > 100) & ~paper_mask(str(item[8]), int(width), int(height)) & head_rows
    if outside.sum() > 6:
        faults.append(f"{int(outside.sum())} pixels of the head outside its paper")
    if not (0 < neck_x < width and 0 < neck_y <= height and 0 < neck_width < width):
        faults.append("neck point outside the picture")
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
    with get_context("spawn").Pool(PROCESSES) as pool:
        for found in pool.imap(check_head, list(items.items()), chunksize=16):
            faults += found
    return faults
