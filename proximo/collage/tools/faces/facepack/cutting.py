"""Cuts one head out of its photo: face, hair, ears, beard, headwear and a short piece of neck.

The parsing model says what each pixel is. This module decides where the scissors go. All lengths
are measured in face heights (eyes to chin), so one set of numbers fits every photo.
"""

import hashlib
from typing import Dict, List, NamedTuple, Tuple

import cv2
import numpy as np
from scipy import ndimage

from .parsing import CLOTHING, EAR, FACE, HAIR, HEADWEAR, NECK
from .vision import Face

NECK_DEPTH = 0.30  # how far below the jaw the middle of the neck cut sits
SHORTEST_NECK = 0.06
# How much lower the middle of the cut is than its ends, per neck width. The first is the usual
# cut, the deeper ones follow a round or pointed collar.
NECK_SAGS = (0.13, 0.17, 0.21, 0.26, 0.31)
EXTRA_SLANTS = (0.0, -6.0, 6.0, -12.0, 12.0)  # degrees, for collars that are higher on one side
NECK_FLARE = np.tan(np.radians(9))  # the neck may widen this fast, so shoulders fall away
CLOTH_MARGIN = 3  # photo pixels trimmed off beside clothing
OVERLAP = 4.0  # the photo runs on this many pixels below the scissor cut, so no gap can show
SOLID = 127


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


class Cut(NamedTuple):
    """What stays of the photo, and the line where the scissors go through the neck."""

    mask: np.ndarray  # float32, 1 keeps the pixel
    line: NeckLine
    jaw: float
    depth: float
    labels: np.ndarray


def seeded(player_id: str, purpose: str) -> np.random.Generator:
    """The same player always gets the same hand-cut wobble."""
    digest = hashlib.sha256(f"{purpose}:{player_id}".encode()).digest()
    return np.random.default_rng(int.from_bytes(digest[:8], "big"))


def disc(radius: float) -> np.ndarray:
    size = max(1, int(round(radius))) * 2 + 1
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size, size))


def component_at(mask: np.ndarray, points: List[np.ndarray]) -> np.ndarray:
    """The connected part of a mask that holds most of the points, or its largest part."""
    count, parts, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=4)
    if count <= 1:
        return np.zeros_like(mask, bool)
    votes = np.zeros(count)
    height, width = mask.shape
    for point in points:
        column = int(np.clip(point[0], 0, width - 1))
        row = int(np.clip(point[1], 0, height - 1))
        votes[parts[row, column]] += 1
    votes[0] = 0
    best = int(votes.argmax()) if votes.max() > 0 else 1 + int(stats[1:, cv2.CC_STAT_AREA].argmax())
    return parts == best


def solid_part(area: np.ndarray, face: Face) -> np.ndarray:
    """The face without specks and without thin strips that run out into the shoulders."""
    opened = cv2.morphologyEx(area.astype(np.uint8), cv2.MORPH_OPEN, disc(0.045 * face.height))
    core = component_at(opened.astype(bool), [face.eyes, face.nose.mean(axis=0), face.mouth])
    return (cv2.dilate(core.astype(np.uint8), disc(0.02 * face.height)) > 0) & area


def label_photo(photo: np.ndarray, groups: np.ndarray, face: Face) -> Tuple[np.ndarray, np.ndarray]:
    """Gives every solid pixel one body part. Background is no option inside the cut-out."""
    solid = component_at(photo[..., 3] > SOLID, [face.eyes, face.nose.mean(axis=0), face.mouth])
    smooth = np.stack([cv2.blur(groups[index], (5, 5)) for index in range(1, len(groups))])
    labels = np.where(solid & (smooth.max(axis=0) > 12), smooth.argmax(axis=0) + 1, 0).astype(np.uint8)
    unknown = solid & (labels == 0)
    if unknown.any():
        distance, nearest = ndimage.distance_transform_edt(labels == 0, return_indices=True)
        close = unknown & (distance < 0.15 * face.height)
        labels[close] = labels[nearest[0], nearest[1]][close]
    labels[(labels == FACE) & ~solid_part(labels == FACE, face)] = NECK
    # A patterned headband or cap can be read as clothing. Clothing never ends above the mouth.
    count, parts, stats, _ = cv2.connectedComponentsWithStats((labels == CLOTHING).astype(np.uint8))
    for index in range(1, count):
        lowest = stats[index, cv2.CC_STAT_TOP] + stats[index, cv2.CC_STAT_HEIGHT]
        if lowest < face.mouth[1] - 0.1 * face.height:
            labels[parts == index] = HEADWEAR
    return solid, labels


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


def find_jaw(face_part: np.ndarray, face: Face) -> float:
    """Lowest row of the face, beard included."""
    height, width = face_part.shape
    first = int(np.clip(face.chin[0] - 0.4 * face.height, 0, width - 1))
    last = int(np.clip(face.chin[0] + 0.4 * face.height, first + 1, width))
    rows = np.flatnonzero(face_part[:, first:last].any(axis=1))
    lowest = float(rows.max()) if rows.size else float(face.chin[1])
    return float(np.clip(lowest, face.chin[1] - 0.1 * face.height, face.chin[1] + 0.4 * face.height))


def first_rows(area: np.ndarray, start: int) -> np.ndarray:
    """In every column the first row of the area at or below `start`, infinity where there is none."""
    below = area[start:]
    return np.where(below.any(axis=0), below.argmax(axis=0) + float(start), np.inf)


def last_rows(area: np.ndarray) -> np.ndarray:
    """In every column the last row of the area, minus infinity where there is none."""
    height = area.shape[0]
    return np.where(area.any(axis=0), height - 1.0 - area[::-1].argmax(axis=0), -np.inf)


def choose_line(labels: np.ndarray, edges: np.ndarray, jaw: float, face: Face, wanted: float, slant: float) -> Tuple[NeckLine, float]:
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
    return NeckLine((left[0] + right[0]) / 2, half_width, middle[1], middle[1] - level, (right[1] - left[1]) / (2 * half_width))


def mark_by_hand(labels: np.ndarray, solid: np.ndarray, override: Dict[str, object]) -> None:
    """Applies the corrections from the overrides file: `keep` is neck, `erase` is not the head."""
    for name, label in (("keep", NECK), ("erase", CLOTHING)):
        for corners in override.get(name, ()):  # type: ignore[attr-defined]
            drawn = np.zeros(labels.shape, np.uint8)
            cv2.fillPoly(drawn, [np.round(np.array(corners)).astype(np.int32)], 1)
            labels[drawn.astype(bool) & solid] = label


def cut_head(player_id: str, photo: np.ndarray, groups: np.ndarray, face: Face, override: Dict[str, object]) -> Cut:
    """Decides what stays: the head and a neck with a curved end."""
    unit = face.height
    solid, labels = label_photo(photo, groups, face)
    mark_by_hand(labels, solid, override)
    face_part = labels == FACE
    jaw = find_jaw(face_part, face)
    inside = face_part | (labels == NECK)
    start_row = int(max(0, face.mouth[1]))
    last_row = int(min(photo.shape[0], jaw + 0.75 * unit))
    sides = head_sides(labels, face)
    covered = np.isin(labels, (EAR, HAIR, HEADWEAR))
    edges = neck_edges(inside, covered, range(start_row, last_row), float(face.chin[0]), int(0.03 * unit), sides)
    slant = float(seeded(player_id, "neck").uniform(-4, 4))
    if "cutLine" in override:
        line = line_by_hand(override["cutLine"])  # type: ignore[arg-type]
        depth = (line.bottom - jaw) / unit
    else:
        line, depth = choose_line(labels, edges, jaw, face, float(override.get("neckDepth", NECK_DEPTH)), slant)

    rows, columns = np.mgrid[0:photo.shape[0], 0:photo.shape[1]].astype(np.float32)
    above_line = rows <= line.row_at(columns)
    neck_sides = np.zeros_like(solid)
    for row, left, right in edges:
        neck_sides[int(row), int(np.ceil(left)):int(np.floor(right)) + 1] = True
    # Beside the jaw the neck runs on up to the ears.
    if len(edges):
        neck_sides[int(face.eyes[1]):start_row, int(edges[0, 1]):int(edges[0, 2]) + 1] = True
    neck_part = (labels == NECK) & neck_sides & above_line
    hair_end = line.bottom - line.sag + 0.06 * unit
    head_part = face_part | covered & (rows <= hair_end)
    # Nothing but the head reaches above the eyes, whatever the model calls it.
    head_part |= solid & (labels != CLOTHING) & (rows < face.eyes[1])
    keep = head_part | neck_part
    keep = cv2.morphologyEx(keep.astype(np.uint8), cv2.MORPH_CLOSE, disc(2)).astype(bool) & solid
    keep = component_at(keep, [face.eyes, face.nose.mean(axis=0), face.mouth])
    removed = solid & ~keep
    removed |= (photo[..., 3] > 0) & ~solid & (cv2.dilate(keep.astype(np.uint8), disc(6)) == 0)
    grown = cv2.dilate(removed.astype(np.uint8), disc(CLOTH_MARGIN - 1)).astype(np.float32)
    mask = 1 - np.clip((cv2.GaussianBlur(grown, (0, 0), 1.6) - 0.25) / 0.5, 0, 1)
    return Cut(mask.astype(np.float32), line._replace(bottom=line.bottom - OVERLAP), jaw, depth, labels)
