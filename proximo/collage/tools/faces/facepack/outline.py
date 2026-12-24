"""The scissor cut: a cream paper border around the head, and a clean cut through the neck.

Scissors that follow a head leave a strip of paper around it. Through the neck they cut the
photo itself, so there is no paper line between the photo and the drawn neck below it.
"""

import base64
from typing import Tuple

import cv2
import numpy as np
from scipy import ndimage
from skimage.measure import find_contours

from .cutting import seeded

BORDER = 0.05  # of the head's height
FEWEST_POINTS = 24
MOST_POINTS = 38
NEAREST = 0.6  # no edge comes closer to the photo than this share of the border


def offset_contour(alpha: np.ndarray, border: float, floor: np.ndarray) -> np.ndarray:
    """The line at `border` pixels around the head, with narrow gaps bridged. Points are x, y.

    `floor` is the height of the neck cut in every column; nothing reaches below it.
    """
    bridge = border * 1.6
    room = int(np.ceil(border + bridge)) + 4
    outside = np.pad(alpha, room) < 0.3
    grown = ndimage.distance_transform_edt(outside) <= border + bridge
    inside = ndimage.distance_transform_edt(grown) - bridge
    rows = np.arange(grown.shape[0], dtype=float)[:, None]
    above_cut = np.pad(floor, room, mode="edge")[None, :] + room - rows
    longest = max(find_contours(np.minimum(inside, above_cut), 0.0), key=len)
    return longest[:, ::-1] - room


def edge_clearance(points: np.ndarray, distance: np.ndarray) -> np.ndarray:
    """Smallest distance to the photo along each edge of the polygon."""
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


def simplify(contour: np.ndarray, border: float) -> np.ndarray:
    """Fewest corners first, then finer until the count is inside the allowed range."""
    closed = contour[:-1].astype(np.float32).reshape(-1, 1, 2)
    best = None
    for tolerance in np.linspace(0.42, 0.04, 39) * border:
        polygon = cv2.approxPolyDP(closed, float(tolerance), True).reshape(-1, 2)
        if len(polygon) > MOST_POINTS and best is not None:
            break
        best = polygon
        if len(polygon) >= FEWEST_POINTS:
            break
    return best.astype(float)


def limit_points(points: np.ndarray) -> np.ndarray:
    """Drops the corners that matter least until few enough are left."""
    while len(points) > MOST_POINTS:
        before, after = np.roll(points, 1, axis=0), np.roll(points, -1, axis=0)
        first, second = points - before, after - before
        area = np.abs(first[:, 0] * second[:, 1] - first[:, 1] * second[:, 0])
        points = np.delete(points, int(area.argmin()), axis=0)
    return points


def scissor_outline(alpha: np.ndarray, border: float, player_id: str, floor: np.ndarray) -> np.ndarray:
    """Corners (x, y) of the paper: clear of the head all around, and flush through the neck."""

    def cut_at(points: np.ndarray) -> np.ndarray:
        return np.interp(points[:, 0], np.arange(len(floor)), floor)

    points = limit_points(simplify(offset_contour(alpha, border, floor), border))
    on_cut = points[:, 1] > cut_at(points) - 0.12 * border
    # Near its end the neck may touch the edge of the paper, so only the head above it is guarded.
    rows = np.arange(alpha.shape[0], dtype=float)[:, None]
    guarded = (alpha >= 0.3) & (rows < floor[None, :] - 1.3 * border)
    room = int(np.ceil(border * 3))
    distance = ndimage.distance_transform_edt(~np.pad(guarded, room))
    generator = seeded(player_id, "outline")
    wobble = generator.uniform(-0.10, 0.24, len(points)) * border
    points = points + outward(points) * np.where(on_cut, 0, wobble)[:, None]
    for _ in range(12):
        clearance = edge_clearance(points + room, distance)
        tight = clearance < NEAREST * border
        if not tight.any():
            break
        push = np.where(tight, np.maximum(NEAREST * border - clearance, 0) + 0.6, 0)
        push = np.maximum(push, np.roll(push, 1))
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
