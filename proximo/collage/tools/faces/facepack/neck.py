"""The neck: where its sides run, and where the scissors go through it.

All lengths are measured in face heights (eyes to chin), so one set of numbers fits every photo.
"""

from typing import List, NamedTuple, Tuple

import cv2
import numpy as np
from scipy import ndimage

from .parsing import CLOTHING, EAR, FACE, HAIR, HEADWEAR
from .vision import Face

NECK_DEPTH = 0.36  # how far below the jaw the middle of the neck cut sits
SHORTEST_NECK = 0.06
# How much lower the middle of the cut is than its ends, per neck width. The first is the usual
# cut, the deeper ones follow a round or pointed collar.
NECK_SAGS = (0.13, 0.17, 0.21, 0.26, 0.31)
EXTRA_SLANTS = (0.0, -6.0, 6.0, -12.0, 12.0)  # degrees, for collars that are higher on one side
NECK_FLARE = np.tan(np.radians(9))  # the neck may widen this fast, so shoulders fall away
CLOTH_MARGIN = 3  # photo pixels trimmed off beside clothing
SIDE_SMOOTHING = 0.12  # steps in the sides shorter than this are cut straight
SIDE_MARGIN = 2.0  # photo pixels, so the sides are always a fresh cut and never the ragged old edge
EASE_IN = 0.16  # the sides reach their final line this far below the end of the jaw
CORNER = 0.09  # radius of the two lower corners


class NeckLine(NamedTuple):
    """The curved cut across the neck, in photo pixels."""

    middle_x: float
    half_width: float
    bottom: float
    sag: float
    slant: float

    def row_at(self, columns: np.ndarray) -> np.ndarray:
        offset = (columns - self.middle_x) / max(self.half_width, 1.0)
        return self.bottom - self.sag * np.minimum(offset ** 2, 1.35) + self.slant * offset * self.half_width


def disc(radius: float) -> np.ndarray:
    size = max(1, int(round(radius))) * 2 + 1
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))


def row_runs(row: np.ndarray, bridge: int) -> List[Tuple[int, int]]:
    """Start and end (inclusive) of each run of true pixels, joining gaps up to `bridge`."""
    padded = np.concatenate(([False], row, [False]))
    edges = np.flatnonzero(padded[1:] != padded[:-1])
    runs: List[Tuple[int, int]] = []
    for start, end in zip(edges[::2], edges[1::2] - 1):
        if runs and start - runs[-1][1] - 1 <= bridge:
            runs[-1] = (runs[-1][0], int(end))
        else:
            runs.append((int(start), int(end)))
    return runs


def head_sides(labels: np.ndarray, face: Face) -> Tuple[float, float]:
    """How far the head reaches to both sides between eyes and mouth. Loose strands do not count."""
    first, last = int(face.eyes[1]), max(int(face.mouth[1]), int(face.eyes[1]) + 1)
    head = np.isin(labels[max(first, 0):last], (FACE, EAR, HAIR, HEADWEAR))
    columns = np.flatnonzero(head.mean(axis=0) > 0.2)
    if columns.size == 0:
        return -np.inf, np.inf
    return float(columns[0]), float(columns[-1])


def neck_edges(
    inside: np.ndarray, covered: np.ndarray, rows: range, center: float, bridge: int, sides: Tuple[float, float],
) -> np.ndarray:
    """Follows the neck downwards. Returns rows of (row, left, right), shoulders trimmed off.

    A neck starts no wider than the head above it, which keeps raised shoulders out. `covered` is
    hair, ears and headwear: where one of them hangs over the neck, the real side is further out.
    """
    followed = []
    previous = (center - 1.0, center + 1.0)
    left_limit, right_limit = sides
    for row in rows:
        runs = row_runs(inside[row], bridge)
        if not runs:
            break
        overlaps = [min(end, previous[1]) - max(start, previous[0]) for start, end in runs]
        best = int(np.argmax(overlaps))
        if overlaps[best] < -0.02 * inside.shape[1]:
            break
        left = max(runs[best][0], left_limit)
        right = min(runs[best][1], right_limit)
        if right - left < 4:
            break
        followed.append((row, left, right))
        previous = (left, right)
        hidden_left = covered[row, max(int(left) - 2, 0)]
        hidden_right = covered[row, min(int(right) + 2, covered.shape[1] - 1)]
        left_limit = (max(left_limit, sides[0]) if hidden_left else left) - NECK_FLARE
        right_limit = (min(right_limit, sides[1]) if hidden_right else right) + NECK_FLARE
    return np.array(followed, dtype=float).reshape(-1, 3)


def smooth_sides(edges: np.ndarray, labels: np.ndarray, unit: float) -> np.ndarray:
    """Cuts both sides straight where the labels have steps, always inside the skin.

    Where the jaw ends the cut starts on the old edge and eases in, so there is no step.
    """
    window = max(3, int(SIDE_SMOOTHING * unit))
    smooth = edges.copy()
    rows = edges[:, 0].astype(int)
    for column, inner, inwards in ((1, ndimage.maximum_filter1d, 1), (2, ndimage.minimum_filter1d, -1)):
        side = inner(edges[:, column], window, mode="nearest")
        side = ndimage.gaussian_filter1d(side, window / 2.5, mode="nearest") + SIDE_MARGIN * inwards
        beside = np.clip(edges[:, column].astype(int) + 3 * inwards, 0, labels.shape[1] - 1)
        still_face = np.flatnonzero(labels[rows, beside] == FACE)
        jaw_end = rows[still_face[-1]] if len(still_face) else rows[0]
        share = np.clip((rows - jaw_end) / (EASE_IN * unit), 0, 1)
        share = share * share * (3 - 2 * share)
        smooth[:, column] = edges[:, column] * (1 - share) + side * share
    return smooth


def first_rows(area: np.ndarray, start: int) -> np.ndarray:
    """In every column the first row of the area at or below `start`, infinity where there is none."""
    below = area[start:]
    return np.where(below.any(axis=0), below.argmax(axis=0) + float(start), np.inf)


def last_rows(area: np.ndarray) -> np.ndarray:
    """In every column the last row of the area, minus infinity where there is none."""
    height = area.shape[0]
    return np.where(area.any(axis=0), height - 1.0 - area[::-1].argmax(axis=0), -np.inf)


def choose_line(
    labels: np.ndarray, edges: np.ndarray, jaw: float, face: Face, wanted: float, slant: float,
) -> Tuple[NeckLine, float]:
    """The best scissor line: a long neck, no cloth in it, and as plain a curve as possible."""
    unit = face.height
    cloth = cv2.dilate((labels == CLOTHING).astype(np.uint8), disc(CLOTH_MARGIN)).astype(bool)
    cloth_from = first_rows(cloth, int(edges[0, 0]))
    face_to = last_rows(labels == FACE)
    best_score, best_line, best_depth = -np.inf, None, SHORTEST_NECK
    for depth in np.arange(min(SHORTEST_NECK, wanted), wanted + 0.001, 0.01):
        bottom = jaw + depth * unit
        near = edges[(edges[:, 0] >= jaw - 0.12 * unit) & (edges[:, 0] <= bottom)]
        near = near if len(near) else edges[-1:]
        widest = near[int(np.argmax(near[:, 2] - near[:, 1]))]
        columns = np.arange(max(int(widest[1]), 0), min(int(widest[2]), labels.shape[1] - 1) + 1)
        for sag_share in NECK_SAGS:
            sag = sag_share * (widest[2] - widest[1])
            end = edges[int(np.argmin(np.abs(edges[:, 0] - (bottom - sag))))]
            missing = max(0.0, bottom - sag - edges[-1, 0]) / unit
            for extra in EXTRA_SLANTS:
                angle = np.tan(np.radians(slant + extra))
                line = NeckLine((end[1] + end[2]) / 2, max((end[2] - end[1]) / 2, 2.0), bottom, sag, angle)
                rows = line.row_at(columns.astype(float))
                in_cloth = float((rows > cloth_from[columns]).mean())
                in_face = float((rows < face_to[columns] + 0.02 * unit).mean())
                score = depth / wanted - 2.2 * in_cloth - 6 * in_face - 8 * missing
                score -= 2.0 * (sag_share - NECK_SAGS[0]) + 0.012 * abs(extra)
                if score > best_score:
                    best_score, best_line, best_depth = score, line, float(depth)
    return best_line, best_depth


def line_by_hand(points: List[List[float]]) -> NeckLine:
    """A cut given as three [x, y] points: left end, middle, right end."""
    left, middle, right = (np.array(point, dtype=float) for point in points)
    half_width = (right[0] - left[0]) / 2
    level = (left[1] + right[1]) / 2
    slant = (right[1] - left[1]) / (2 * half_width)
    return NeckLine((left[0] + right[0]) / 2, half_width, middle[1], middle[1] - level, slant)


def neck_area(shape: Tuple[int, int], edges: np.ndarray, top: float, line: NeckLine, unit: float) -> np.ndarray:
    """Everything between the two sides, from `top` down to the cut, with rounded lower corners."""
    area = np.zeros(shape, np.uint8)
    if not len(edges):
        return area.astype(bool)
    radius = CORNER * unit
    rows, columns = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
    # Beside the jaw the neck runs on up to the ears. Rounding needs some room above that.
    first = int(max(0, top - 3 * radius))
    level = np.clip(np.arange(shape[0]), edges[0, 0], edges[-1, 0])
    left, right = np.interp(level, edges[:, 0], edges[:, 1]), np.interp(level, edges[:, 0], edges[:, 2])
    between = (columns >= left[:, None]) & (columns <= right[:, None]) & (rows <= line.row_at(columns))
    area[first:int(edges[-1, 0]) + 1] = between[first:int(edges[-1, 0]) + 1]
    padded = cv2.copyMakeBorder(area, 0, 0, int(radius) + 2, int(radius) + 2, cv2.BORDER_CONSTANT, value=0)
    rounded = cv2.morphologyEx(padded, cv2.MORPH_OPEN, disc(radius))[:, int(radius) + 2:-(int(radius) + 2)]
    rounded[: int(max(0, top))] = 0
    return rounded.astype(bool)
