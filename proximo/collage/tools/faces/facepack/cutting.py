"""Cuts one head out of its photo: face, hair, ears, beard, headwear and a short piece of neck.

The parsing model says what each pixel is. This module decides what stays.
"""

import hashlib
from typing import Dict, List, NamedTuple, Tuple

import cv2
import numpy as np
from scipy import ndimage

from .neck import (
    CLOTH_MARGIN, NECK_DEPTH, NeckLine, choose_line, disc, head_sides, line_by_hand, neck_area, neck_edges,
    smooth_sides,
)
from .parsing import CLOTHING, EAR, FACE, HAIR, HEADWEAR, NECK
from .vision import Face

OVERLAP = 4.0  # the photo runs on this many pixels below the scissor cut, so no gap can show
SOLID = 127
SLIT = 4  # half the width of the gaps that close again, in photo pixels
SMOOTHING = 4.0  # radius of the bumps that `trim` cuts away with the rim, in photo pixels
TRIM_FADE = 0.16  # `trim` runs out over this height, in face heights


class Cut(NamedTuple):
    """What stays of the photo, and the line where the scissors go through the neck."""

    mask: np.ndarray  # float32, 1 keeps the pixel
    skin: np.ndarray  # bool, bare skin below the eyes and the space beside it: here the border runs out
    line: NeckLine
    depth: float  # length of the neck, in face heights
    labels: np.ndarray


def seeded(player_id: str, purpose: str) -> np.random.Generator:
    """The same player always gets the same hand-cut wobble."""
    digest = hashlib.sha256(f"{purpose}:{player_id}".encode()).digest()
    return np.random.default_rng(int.from_bytes(digest[:8], "big"))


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


def find_jaw(face_part: np.ndarray, face: Face) -> float:
    """Lowest row of the face, beard included."""
    height, width = face_part.shape
    first = int(np.clip(face.chin[0] - 0.4 * face.height, 0, width - 1))
    last = int(np.clip(face.chin[0] + 0.4 * face.height, first + 1, width))
    rows = np.flatnonzero(face_part[:, first:last].any(axis=1))
    lowest = float(rows.max()) if rows.size else float(face.chin[1])
    return float(np.clip(lowest, face.chin[1] - 0.1 * face.height, face.chin[1] + 0.4 * face.height))


def solid_jaw(face_part: np.ndarray, jaw: float, face: Face) -> np.ndarray:
    """The face without the thin strips of it that the model sees along the sides of the neck."""
    radius = 0.10 * face.height
    core = cv2.morphologyEx(face_part.astype(np.uint8), cv2.MORPH_OPEN, disc(radius))
    # Opening also rounds the small corners of the face itself, so those come back.
    near = cv2.dilate(core, disc(0.03 * face.height)).astype(bool)
    return face_part & near & (np.arange(len(face_part))[:, None] <= jaw + 1)


def mark_by_hand(labels: np.ndarray, solid: np.ndarray, override: Dict[str, object]) -> None:
    """Applies the corrections from the overrides file: `keep` is neck, `erase` is not the head."""
    for name, label in (("keep", NECK), ("erase", CLOTHING)):
        for corners in override.get(name, ()):  # type: ignore[attr-defined]
            drawn = np.zeros(labels.shape, np.uint8)
            cv2.fillPoly(drawn, [np.round(np.array(corners)).astype(np.int32)], 1)
            labels[drawn.astype(bool) & solid] = label


def trim_rim(solid: np.ndarray, pixels: float, row: float, unit: float) -> np.ndarray:
    """A mask that takes a strip off the edge of the head above `row` and rounds off small bumps.

    For rims that mirror the coloured wall of the studio. The scissors simply cut further in.
    """
    rows = np.arange(solid.shape[0])[:, None]
    share = np.clip((row - rows) / (TRIM_FADE * unit), 0, 1)
    bumps = np.minimum(SMOOTHING, pixels) * share
    inner = ndimage.distance_transform_edt(solid) > pixels * share + bumps
    left = np.clip(bumps + 1 - ndimage.distance_transform_edt(~inner), 0, 1)
    left = cv2.GaussianBlur(left.astype(np.float32), (0, 0), 0.8)
    return 1 - np.clip(3 * share, 0, 1) * (1 - left)


def cut_head(player_id: str, photo: np.ndarray, groups: np.ndarray, face: Face, override: Dict[str, object]) -> Cut:
    """Decides what stays: the head and a neck with a curved end."""
    unit = face.height
    solid, labels = label_photo(photo, groups, face)
    mark_by_hand(labels, solid, override)
    face_part = labels == FACE
    jaw = find_jaw(face_part, face)
    inside = face_part | (labels == NECK)
    followed = range(int(max(0, face.mouth[1])), int(min(photo.shape[0], jaw + 0.75 * unit)))
    covered = np.isin(labels, (EAR, HAIR, HEADWEAR))
    edges = neck_edges(inside, covered, followed, float(face.chin[0]), int(0.03 * unit), head_sides(labels, face))
    edges = smooth_sides(edges, labels, unit)
    slant = float(seeded(player_id, "neck").uniform(-4, 4))
    if "cutLine" in override:
        line = line_by_hand(override["cutLine"])  # type: ignore[arg-type]
        depth = (line.bottom - jaw) / unit
    else:
        line, depth = choose_line(labels, edges, jaw, face, float(override.get("neckDepth", NECK_DEPTH)), slant)

    rows = np.arange(photo.shape[0])[:, None]
    head_part = face_part | covered & (rows <= line.bottom - line.sag + 0.06 * unit)
    # Nothing but the head reaches above the eyes, whatever the model calls it.
    head_part |= solid & (labels != CLOTHING) & (rows < face.eyes[1])
    keep = head_part | (labels == NECK) & (rows >= face.eyes[1])
    keep = cv2.morphologyEx(keep.astype(np.uint8), cv2.MORPH_CLOSE, disc(2)).astype(bool) & solid
    # Below the mouth only hair, ears and the jaw itself may reach past the sides of the neck.
    area = neck_area(solid.shape, edges, face.eyes[1], line, unit)
    keep &= area | covered | solid_jaw(face_part, jaw, face) | (rows < face.eyes[1])
    keep = component_at(keep & (area | head_part), [face.eyes, face.nose.mean(axis=0), face.mouth])
    # Hair that hangs against the neck stays joined to it, without a slit of paper in between.
    joined = cv2.morphologyEx(keep.astype(np.uint8), cv2.MORPH_CLOSE, disc(SLIT)).astype(bool)
    keep |= joined & solid & (labels != CLOTHING)
    # The soft rim of the photo, and the empty space behind it, go with the skin beside them.
    nearest = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    removed = (solid & ~keep)[nearest[0], nearest[1]]
    removed |= (photo[..., 3] > 0) & ~solid & (cv2.dilate(keep.astype(np.uint8), disc(6)) == 0)
    # Cloth colours the skin beside it, so there the cut goes further in. Through bare skin it does
    # not: a cut that starts beside the jaw would start with a step.
    cloth = cv2.dilate((removed & (labels == CLOTHING)).astype(np.uint8), disc(CLOTH_MARGIN - 1)) > 0
    gone = (cloth | removed).astype(np.float32)
    mask = 1 - np.clip((cv2.GaussianBlur(gone, (0, 0), 1.6) - 0.25) / 0.5, 0, 1)
    if "trim" in override:
        pixels, row = override["trim"]  # type: ignore[misc]
        mask = mask * trim_rim(solid, pixels, row, unit)
    line = line._replace(bottom=line.bottom - OVERLAP)
    # The soft rim of the cut-out is skin where the pixels beside it are.
    beside = ndimage.distance_transform_edt(~keep, return_distances=False, return_indices=True)
    skin = (~covered)[beside[0], beside[1]] & (rows >= face.eyes[1])
    return Cut(mask.astype(np.float32), skin, line, depth, labels)
