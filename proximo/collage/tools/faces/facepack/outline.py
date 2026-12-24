"""The scissor cut: a cream paper border around the head, and a clean cut through the neck.

Scissors that follow a head leave a strip of paper around it. At the jaw the strip runs out, and
from there on they cut the photo itself, along both sides of the neck and across it. So the photo's
neck lies on the drawn body skin to skin, without a spike of paper in between.
"""

import base64
from typing import Tuple

import cv2
import numpy as np
from scipy import ndimage
from skimage.measure import find_contours

from .cutting import seeded

BORDER = 0.05  # of the head's height
BARE_NECK = 2.2  # the end of the neck without any border, in border widths above the cut
NECK_FADE = 2.2  # above that, the border grows to its full width over this many border widths
INSET = 0.16  # along the bare neck the scissors cut this far into the photo, in border widths
CURLS = 0.2  # bumps in the silhouette smaller than this do not reach the edge of the paper
HEAD_POINTS = 17  # corners around the head, or a few more
MOST_POINTS = 38  # with the neck
NEAREST = 0.6  # no edge comes closer to the head than this share of the border


def paper_contour(alpha: np.ndarray, skin: np.ndarray, border: float, floor: np.ndarray) -> np.ndarray:
    """The edge of the paper as x, y points, with narrow gaps in the head's silhouette bridged.

    `skin` is jaw and neck: there the border runs out on the way down to the cut. Hair, ears and
    headwear keep theirs. `floor` is the height of the cut in every column.
    """
    bridge = border * 1.6
    room = int(np.ceil(border + bridge)) + 4
    head = np.pad(alpha >= 0.3, room)
    throat = np.pad(skin, room) & head

    def around(area: np.ndarray) -> np.ndarray:
        """Above zero within one border of the area."""
        grown = ndimage.distance_transform_edt(~area) <= border + bridge
        return ndimage.distance_transform_edt(grown) - bridge

    rows = np.arange(head.shape[0], dtype=float)[:, None]
    above_cut = np.pad(floor, room, mode="edge")[None, :] + room - rows
    width = np.maximum((1 + INSET) * (above_cut - BARE_NECK * border) / NECK_FADE, 0) - INSET * border
    depth = ndimage.distance_transform_edt(head) - ndimage.distance_transform_edt(~head)
    # Scissors do not follow every curl of a beard.
    fading = np.minimum(around(head), ndimage.gaussian_filter(depth, CURLS * border) + width)
    # Paper around hair that hangs beside the neck ends in a rounded corner.
    hanging = around(head & ~throat)
    hanging = border - np.hypot(np.maximum(border - hanging, 0), np.maximum(border - above_cut, 0))
    paper = np.minimum(np.maximum(hanging, fading), above_cut)
    longest = max(find_contours(paper, 0.0), key=len)
    return longest[:-1, ::-1] - room


def straighten(points: np.ndarray, tolerance: float) -> np.ndarray:
    line = points.astype(np.float32).reshape(-1, 1, 2)
    return cv2.approxPolyDP(line, float(tolerance), False).reshape(-1, 2).astype(float)


def simplify(contour: np.ndarray, border: float, low: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
    """Few corners around the head, a close fit where the paper meets the neck (`low`).

    Returns the corners, and which of them belong to the neck.
    """
    turns = np.flatnonzero(low & ~np.roll(low, 1))
    if not len(turns):
        raise ValueError("the outline never reaches the neck")
    # The neck part starts after the longest stretch around the head.
    lengths = [int(np.argmax(np.roll(low, -int(turn))[::-1])) for turn in turns]
    start = int(turns[int(np.argmax(lengths))])
    ring, low = np.roll(contour, -start, axis=0), np.roll(low, -start)
    last = len(low) - 1 - int(np.argmax(low[::-1]))
    neck = straighten(ring[:last + 1], 0.1 * border)
    around = np.concatenate([ring[last:], ring[:1]])
    best = None
    for tolerance in np.linspace(0.42, 0.04, 39) * border:
        head = straighten(around, tolerance)[1:-1]
        if len(head) + len(neck) > MOST_POINTS and best is not None:
            break
        best = head
        if len(head) >= HEAD_POINTS:
            break
    return np.concatenate([neck, best]), np.arange(len(neck) + len(best)) < len(neck)


def limit_points(points: np.ndarray, on_neck: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
    """Drops the corners that matter least until few enough are left."""
    while len(points) > MOST_POINTS:
        before, after = np.roll(points, 1, axis=0), np.roll(points, -1, axis=0)
        first, second = points - before, after - before
        area = np.abs(first[:, 0] * second[:, 1] - first[:, 1] * second[:, 0])
        least = int(area.argmin())
        points, on_neck = np.delete(points, least, axis=0), np.delete(on_neck, least)
    return points, on_neck


def edge_clearance(points: np.ndarray, distance: np.ndarray) -> np.ndarray:
    """Smallest distance to the head along each edge of the polygon."""
    following = np.roll(points, -1, axis=0)
    steps = np.linspace(0, 1, 24)[:, None, None]
    along = points[None] * (1 - steps) + following[None] * steps
    rows = np.clip(np.round(along[..., 1]).astype(int), 0, distance.shape[0] - 1)
    columns = np.clip(np.round(along[..., 0]).astype(int), 0, distance.shape[1] - 1)
    return distance[rows, columns].min(axis=0)


def outward(points: np.ndarray) -> np.ndarray:
    """Unit normals of the polygon's corners, pointing away from the head."""
    before, after = np.roll(points, 1, axis=0), np.roll(points, -1, axis=0)
    along = after - before
    normals = np.stack([along[:, 1], -along[:, 0]], axis=1)
    normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-6)
    area = np.sum(points[:, 0] * after[:, 1] - after[:, 0] * points[:, 1])
    return normals if area > 0 else -normals


def scissor_outline(
    alpha: np.ndarray, skin: np.ndarray, border: float, player_id: str, floor: np.ndarray,
) -> np.ndarray:
    """Corners (x, y) of the paper: clear of the head all around, and flush through the neck."""

    def cut_at(points: np.ndarray) -> np.ndarray:
        return np.interp(points[:, 0], np.arange(len(floor)), floor)

    contour = paper_contour(alpha, skin, border, floor)
    narrow = (BARE_NECK + NECK_FADE) * border
    low = contour[:, 1] > cut_at(contour) - narrow
    points, on_neck = limit_points(*simplify(contour, border, low))
    rows = np.arange(alpha.shape[0], dtype=float)[:, None]
    guarded = (alpha >= 0.3) & ~(skin & (rows > floor[None, :] - narrow))
    room = int(np.ceil(border * 3))
    distance = ndimage.distance_transform_edt(~np.pad(guarded, room))
    wobble = seeded(player_id, "outline").uniform(-0.10, 0.24, len(points)) * border
    points = points + outward(points) * np.where(on_neck, 0, wobble)[:, None]
    for _ in range(12):
        clearance = edge_clearance(points + room, distance)
        tight = clearance < NEAREST * border
        if not tight.any():
            break
        push = np.where(tight, np.maximum(NEAREST * border - clearance, 0) + 0.6, 0)
        push = np.where(on_neck, 0, np.maximum(push, np.roll(push, 1)))
        points = points + outward(points) * push[:, None]
    points[:, 1] = np.minimum(points[:, 1], cut_at(points))
    return points


def encode(points: np.ndarray, size: Tuple[int, int]) -> str:
    """Corners as bytes x, y, x, y ... scaled so 255 is the full width or height."""
    scaled = np.round(points / np.array(size, dtype=float) * 255)
    return base64.b64encode(np.clip(scaled, 0, 255).astype(np.uint8).tobytes()).decode("ascii")


def decode(text: str, size: Tuple[int, int]) -> np.ndarray:
    values = np.frombuffer(base64.b64decode(text), dtype=np.uint8).reshape(-1, 2)
    return values.astype(float) / 255 * np.array(size, dtype=float)
