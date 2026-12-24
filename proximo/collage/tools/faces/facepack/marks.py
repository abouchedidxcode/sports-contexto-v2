"""Covers league and maker logos on headbands with the fabric around them.

Works only inside the headwear area. Skin, hair and everything else stay as photographed.
"""

from typing import List, NamedTuple, Optional, Sequence, Tuple

import cv2
import numpy as np
from scipy import ndimage, sparse
from scipy.sparse.linalg import splu

from .cutting import disc
from .parsing import HAIR, HEADWEAR
from .skin import to_lab
from .vision import Face

SMALLEST_BAND = 0.02  # headwear area per squared face height
STRONG = 20.0  # colour distance of a printed logo from the fabric
FAINT = 4.5  # colour distance of a tonal, stitched logo
MOST_UNEVEN = 9.0  # fabric further than this from its fitted colour is no source for a patch
SAME_AS_BESIDE = 14.0  # colour distance up to which a pixel at the band's edge counts as hair or skin
# Each search: blur, colour distance, rim of the band left out, weight of brightness. Hue alone
# finds the league logo, because the shading along a band's edge changes brightness but not hue.
SEARCHES = (
    (1.3, 14.0, 0.006, 0.0), (1.3, 14.0, 0.030, 0.0), (1.3, 14.0, 0.060, 0.0),
    (1.3, STRONG, 0.018, 0.9), (1.3, STRONG, 0.045, 0.9), (1.3, STRONG, 0.070, 0.9),
    (2.6, FAINT, 0.055, 0.9),
)


def smooth_fabric(lab: np.ndarray, band: np.ndarray, inner: np.ndarray) -> np.ndarray:
    """A gently bending colour surface fitted to the inner fabric, ignoring logos and folds."""
    rows, columns = np.nonzero(inner)
    center_row, center_column = rows.mean(), columns.mean()
    spread = max(np.ptp(columns), 1) / 2

    def terms(row: np.ndarray, column: np.ndarray) -> np.ndarray:
        across = (column - center_column) / spread
        # The band curves over the forehead, so height is measured from a parabola.
        down = (row - center_row) / spread
        return np.stack(
            [np.ones_like(across), across, down, across ** 2, down ** 2, across * down, across ** 3, across ** 4],
            axis=1,
        )

    step = max(1, len(rows) // 12000)
    basis = terms(rows[::step].astype(float), columns[::step].astype(float))
    values = lab[rows[::step], columns[::step]].astype(float)
    weights = np.ones(len(values))
    solution = np.zeros((basis.shape[1], 3))
    for _ in range(12):
        weighted = basis * weights[:, None]
        solution = np.linalg.lstsq(weighted, values * weights[:, None], rcond=None)[0]
        distance = np.linalg.norm(values - np.einsum("ij,jk->ik", basis, solution), axis=1)
        limit = max(3.0, 2.2 * float(np.median(distance)))
        weights = np.clip(1 - (distance / (limit * 2)) ** 2, 0, 1)
    fitted = np.zeros(lab.shape, np.float32)
    rows, columns = np.nonzero(band)
    fitted[rows, columns] = np.einsum("ij,jk->ik", terms(rows.astype(float), columns.astype(float)), solution)
    return fitted


def hull_of(part: np.ndarray) -> np.ndarray:
    """The part with its hollows filled, because a logo is one solid patch."""
    contours, _ = cv2.findContours(part.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    filled = np.zeros(part.shape, np.uint8)
    cv2.fillConvexPoly(filled, cv2.convexHull(np.concatenate(contours)), 1)
    return filled.astype(bool)


class Band(NamedTuple):
    """One headband: its area, the pixels that are plain fabric, and the fabric's smooth colour."""

    area: np.ndarray
    plain: np.ndarray
    fabric: np.ndarray


def find_band(photo: np.ndarray, labels: np.ndarray, face: Face) -> Optional[Band]:
    unit = face.height
    band = labels == HEADWEAR
    if band.sum() < SMALLEST_BAND * unit ** 2:
        return None
    area = cv2.morphologyEx(band.astype(np.uint8), cv2.MORPH_CLOSE, disc(0.02 * unit)).astype(bool)
    area = ndimage.binary_fill_holes(area) & (photo[..., 3] > 200)
    inner = cv2.erode(area.astype(np.uint8), disc(0.03 * unit)).astype(bool)
    if inner.sum() < 400:
        return None
    lab = to_lab(cv2.GaussianBlur(photo[..., :3].astype(np.float32), (0, 0), 1.3))
    fabric = smooth_fabric(lab, area, inner)
    difference = np.linalg.norm(lab - fabric, axis=2)
    noise = float(np.median(difference[inner]))
    return Band(area, inner & (difference < np.clip(2.6 * noise, 6.0, MOST_UNEVEN)), fabric)


def is_enclosed(part: np.ndarray, like_fabric: np.ndarray, solid: np.ndarray, hair: np.ndarray, unit: float) -> bool:
    """A logo sits in the fabric. Hair and skin along the edge of the band do not."""
    if (cv2.dilate(part.astype(np.uint8), disc(4)).astype(bool) & ~solid).any():
        return False
    ring = (cv2.dilate(part.astype(np.uint8), disc(0.05 * unit)) > 0) & solid
    ring &= cv2.dilate(part.astype(np.uint8), disc(0.02 * unit)) == 0
    if not ring.any() or float(like_fabric[ring].mean()) < 0.66 or float(hair[ring].mean()) > 0.2:
        return False
    columns = np.nonzero(part.any(axis=0))[0]
    for first, last in ((0, columns[0]), (columns[-1] + 1, part.shape[1])):
        side = ring[:, first:last]
        if side.sum() > 20 and float(like_fabric[:, first:last][side].mean()) < 0.6:
            return False
    return True


def is_league_logo(part: np.ndarray, shift: np.ndarray) -> bool:
    """Red and blue side by side in one small patch is the league's own logo."""
    red = (shift[..., 1][part] > 14).mean()
    blue = (shift[..., 2][part] < -14).mean()
    return bool(red > 0.05 and blue > 0.05)


def find_marks(photo: np.ndarray, labels: np.ndarray, band: Band, face: Face) -> np.ndarray:
    """Solid patches that differ sharply from the fabric around them."""
    unit = face.height
    solid = photo[..., 3] > 200
    hair = labels == HAIR
    marks = np.zeros_like(solid)
    colour = photo[..., :3].astype(np.float32)
    for blur, threshold, rim, brightness in SEARCHES:
        lab = to_lab(cv2.GaussianBlur(colour, (0, 0), blur))
        shift = lab - band.fabric
        difference = np.linalg.norm(shift * np.array([brightness, 1, 1]), axis=2)
        zone = cv2.erode(band.area.astype(np.uint8), disc(rim * unit)).astype(bool)
        if zone.sum() < 400:
            continue
        noise = float(np.median(difference[zone]))
        full = np.linalg.norm(shift * np.array([0.9, 1, 1]), axis=2)
        like_fabric = (full < max(0.6 * threshold, 3.2 * noise)) & band.area
        found = ((difference > max(threshold, 3.2 * noise)) & zone).astype(np.uint8)
        found = cv2.morphologyEx(found, cv2.MORPH_CLOSE, disc(0.018 * unit))
        count, parts, stats, _ = cv2.connectedComponentsWithStats(found)
        for index in range(1, count):
            width, height = stats[index, cv2.CC_STAT_WIDTH] / unit, stats[index, cv2.CC_STAT_HEIGHT] / unit
            area = stats[index, cv2.CC_STAT_AREA] / unit ** 2
            if 0.03 < width < 0.42 and 0.02 < height < 0.42 and 0.0008 < area < 0.09:
                part = hull_of(parts == index)
                if brightness == 0:
                    logo = is_league_logo(part, shift)
                else:
                    logo = is_enclosed(part, like_fabric, solid, hair, unit)
                if logo:
                    marks |= part
    return marks & band.area


def outer_rim(photo: np.ndarray, band: Band) -> np.ndarray:
    """Pixels along the band's edge that already show the hair or skin beside it."""
    lab = to_lab(cv2.GaussianBlur(photo[..., :3].astype(np.float32), (0, 0), 0.8))
    beside = ((photo[..., 3] > 200) & ~band.area).astype(np.float32)
    near = cv2.GaussianBlur(beside, (0, 0), 4)
    colour = cv2.GaussianBlur(lab * beside[..., None], (0, 0), 4) / np.maximum(near, 1e-3)[..., None]
    alike = band.area & (near > 0.02) & (np.linalg.norm(lab - colour, axis=2) < SAME_AS_BESIDE)
    reached = ndimage.binary_propagation(~band.area, mask=alike | ~band.area) & band.area
    return cv2.dilate(reached.astype(np.uint8), disc(1)).astype(bool) & band.area


def grow(marks: np.ndarray, photo: np.ndarray, band: Band, face: Face) -> np.ndarray:
    """Takes in the stitched rim around a found logo, but no hair that hangs beside it."""
    near_plain = cv2.dilate(band.plain.astype(np.uint8), disc(0.03 * face.height)) > 0
    grown = (cv2.dilate(marks.astype(np.uint8), disc(0.035 * face.height)) > 0) & band.area & (near_plain | marks)
    return grown & ~outer_rim(photo, band)


def spread_inwards(colour: np.ndarray, known: np.ndarray, hole: np.ndarray, spare: np.ndarray) -> np.ndarray:
    """Fills the hole with a smooth blend of the known fabric along its edge.

    Hair, skin and background beside the hole have no say. A hole without any fabric at its
    edge takes the `spare` colour.
    """
    rows, columns = np.nonzero(hole)
    order = np.full(hole.shape, -1)
    order[rows, columns] = np.arange(len(rows))
    pull = 1e-5
    weight = np.full(len(rows), pull)
    target = pull * spare[rows, columns].astype(np.float64)
    links: List[sparse.coo_matrix] = []
    for down, right in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        near = np.clip(rows + down, 0, hole.shape[0] - 1), np.clip(columns + right, 0, hole.shape[1] - 1)
        inside, fabric = hole[near], known[near]
        weight += inside | fabric
        target += np.where(fabric[:, None], colour[near], 0)
        own = np.flatnonzero(inside)
        links.append(sparse.coo_matrix((-np.ones(len(own)), (own, order[near][own])), (len(rows), len(rows))))
    solver = splu((sparse.diags(weight) + sum(links)).tocsc())
    filled = np.zeros_like(colour)
    filled[rows, columns] = solver.solve(target)
    return filled


def fill_with_fabric(photo: np.ndarray, grown: np.ndarray, band: Band) -> np.ndarray:
    """Fills each patch with the fabric's own shade plus the rib texture found beside it."""
    colour = photo[..., :3].astype(np.float32)
    clean = band.plain & ~grown
    weight = clean.astype(np.float32)
    local = cv2.GaussianBlur(weight, (0, 0), 3)
    mean = cv2.GaussianBlur(colour * weight[..., None], (0, 0), 3) / np.maximum(local, 1e-3)[..., None]
    detail = (colour - mean) * weight[..., None]
    spare = np.clip(cv2.cvtColor(band.fabric.astype(np.float32), cv2.COLOR_Lab2RGB) * 255, 0, 255)
    # A rim of three pixels joins the patch to the fabric around it.
    joined = grown | (cv2.dilate(grown.astype(np.uint8), disc(3)).astype(bool) & clean)
    patch = spread_inwards(mean, clean & ~joined, joined, spare)
    count, parts, stats, _ = cv2.connectedComponentsWithStats(joined.astype(np.uint8))
    for index in range(1, count):
        rows, columns = np.nonzero(parts == index)
        patch[rows, columns] += texture_beside(detail, clean, rows, columns)
    distance = ndimage.distance_transform_edt(~grown)
    share = np.where(joined, np.clip(1 - distance / 4, 0, 1), 0)[..., None]
    result = photo.copy()
    result[..., :3] = np.clip(colour * (1 - share) + patch * share, 0, 255).astype(np.uint8)
    return result


def texture_beside(detail: np.ndarray, clean: np.ndarray, rows: np.ndarray, columns: np.ndarray) -> np.ndarray:
    """Rib and weave texture from the nearest stretch of plain fabric of the same shape."""
    width, height = int(np.ptp(columns)) + 7, int(np.ptp(rows)) + 7
    steps = [(down, side * across) for across in (width, width + 14, 2 * width) for side in (1, -1)
             for down in range(-height // 2, height // 2 + 1, 3)]
    steps += [(-height, 0), (height, 0)]
    best, most = np.zeros((len(rows), 3), np.float32), 0.45
    for down, right in steps:
        from_rows = np.clip(rows + down, 0, clean.shape[0] - 1)
        from_columns = np.clip(columns + right, 0, clean.shape[1] - 1)
        share = float(clean[from_rows, from_columns].mean()) - 0.002 * abs(down) - 0.0004 * abs(right)
        if share > most:
            best, most = detail[from_rows, from_columns], share
    return best


def cover_marks(
    photo: np.ndarray, labels: np.ndarray, face: Face,
    corners: Sequence[Sequence[Sequence[float]]] = (), search: bool = True,
) -> Tuple[np.ndarray, int]:
    """The photo without headband logos, and how many logo pixels were covered.

    `corners` adds patches by hand, each a list of [x, y] corners in photo pixels.
    `search` switches the automatic search off for bands it misreads.
    """
    band = find_band(photo, labels, face)
    if band is None:
        return photo, 0
    patches = np.zeros(band.area.shape, bool)
    if search:
        patches |= grow(find_marks(photo, labels, band, face), photo, band, face)
    for patch in corners:
        drawn = np.zeros(patches.shape, np.uint8)
        cv2.fillPoly(drawn, [np.round(np.array(patch)).astype(np.int32)], 1)
        patches |= cv2.dilate(drawn, disc(1)).astype(bool) & (photo[..., 3] > 0)
    if not patches.any():
        return photo, 0
    return fill_with_fabric(photo, patches, band), int(patches.sum())
