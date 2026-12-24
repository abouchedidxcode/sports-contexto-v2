"""Edge cleaning and uniform scaling. The inside of the face is never changed."""

from typing import NamedTuple, Tuple

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

from .neck import disc

EDGE_PIXELS = 3.0  # photo pixels at the rim whose colour may come from the old background
STRAND_WIDTH = 8  # narrower than this, in photo pixels, hair and jewellery have no inside of their own
STRAND_REACH = 5  # and they stick out at least this far
PADDING = 160


class Picture(NamedTuple):
    """A scaled cut-out. Colour is 0 to 255 and not premultiplied, alpha is 0 to 1."""

    colour: np.ndarray
    alpha: np.ndarray


def tighten(alpha: np.ndarray) -> np.ndarray:
    """Pulls the soft rim in by about half a pixel, which drops the faint outer fringe."""
    return np.clip((alpha - 0.3) / 0.62, 0, 1)


def spread(colour: np.ndarray, known: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
    """How far every pixel is from a known one, and the mean colour of the known ones around it."""
    distance, nearest = ndimage.distance_transform_edt(~known, return_indices=True)
    weight = known.astype(np.float32)
    near = cv2.GaussianBlur(weight, (0, 0), 2.0)
    mean = cv2.GaussianBlur(colour * weight[..., None], (0, 0), 2.0) / np.maximum(near, 1e-4)[..., None]
    return distance, np.where((near > 0.02)[..., None], mean, colour[nearest[0], nearest[1]])


def middle_of_strands(alpha: np.ndarray) -> np.ndarray:
    """The middle line of braids, rings and loose hairs that are too thin to have an inside."""
    shape = (alpha > 0.5).astype(np.uint8)
    thick = cv2.morphologyEx(shape, cv2.MORPH_OPEN, disc(STRAND_WIDTH / 2))
    # A corner of the head is thin too, but it does not reach far out of the thick part.
    _, parts = cv2.connectedComponents(shape & ~thick)
    reach = ndimage.maximum(ndimage.distance_transform_edt(thick == 0), parts, np.arange(parts.max() + 1))
    strand = (np.asarray(reach) >= STRAND_REACH)[parts] & (parts > 0)
    depth = cv2.distanceTransform(shape, cv2.DIST_L2, 3)
    return strand & (alpha > 0.9) & (depth >= cv2.dilate(depth, disc(1)) - 1e-3)


def clean_rim(colour: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Gives the outermost pixels the colour found just inside them, so no old background glows."""
    core = cv2.erode((alpha > 0.97).astype(np.uint8), disc(2)).astype(bool)
    if not core.any():
        return colour
    distance, inner = spread(colour, core)
    strands = middle_of_strands(alpha)
    if strands.any():
        # A thin strand keeps its own colour. The nearest inside may be an ear or a cheek.
        to_strand, own = spread(colour, strands)
        inner = np.where((to_strand < distance)[..., None], own, inner)
        distance = np.minimum(distance, to_strand)
    rim = (alpha > 0) & ~core
    share = np.clip(distance / EDGE_PIXELS, 0, 1)[..., None].astype(np.float32)
    return np.where(rim[..., None], colour * (1 - share) + inner * share, colour)


def prepare(photo: np.ndarray, mask: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
    """Cleaned colour and final transparency at photo size, padded so a border always fits."""
    alpha = tighten(photo[..., 3].astype(np.float32) / 255)
    colour = clean_rim(photo[..., :3].astype(np.float32), photo[..., 3].astype(np.float32) / 255)
    alpha = alpha * mask
    # Specks left behind by the cut are not part of the head.
    count, parts, stats, _ = cv2.connectedComponentsWithStats((alpha > 0.02).astype(np.uint8))
    if count > 2:
        largest = 1 + int(stats[1:, cv2.CC_STAT_AREA].argmax())
        alpha = np.where(parts == largest, alpha, 0)
    pad = ((PADDING, PADDING), (PADDING, PADDING))
    return np.pad(colour, pad + ((0, 0),)), np.pad(alpha, pad)


def fill_hidden(pixels: np.ndarray) -> np.ndarray:
    """Lets the colours of the head run on, ever softer, under the fully transparent pixels.

    A graphics card shrinks a picture without asking which pixels can be seen. Black there would
    draw a dark line around every small head. Only visible pixels go in, so nothing else can hide.
    """
    alpha = pixels[..., 3:].astype(np.float32) / 255
    sums, weights = [pixels[..., :3] * alpha], [alpha]
    while max(sums[-1].shape[:2]) > 1:
        size = tuple((side + 1) // 2 for side in sums[-1].shape[1::-1])
        sums.append(cv2.resize(sums[-1], size, interpolation=cv2.INTER_AREA).reshape(size[1], size[0], 3))
        weights.append(cv2.resize(weights[-1], size, interpolation=cv2.INTER_AREA).reshape(size[1], size[0], 1))
    colour = sums[-1] / np.maximum(weights[-1], 1e-6)
    for known, weight in zip(sums[-2::-1], weights[-2::-1]):
        wide = cv2.resize(colour, known.shape[1::-1], interpolation=cv2.INTER_LINEAR).reshape(known.shape)
        colour = known + (1 - weight) * wide
    filled = pixels.copy()
    hidden = pixels[..., 3] == 0
    filled[hidden, :3] = np.round(np.clip(colour[hidden], 0, 255)).astype(np.uint8)
    return filled


def resample(channel: np.ndarray, box: Tuple[float, float, float, float], size: Tuple[int, int]) -> np.ndarray:
    image = Image.fromarray(channel.astype(np.float32), mode="F")
    return np.asarray(image.resize(size, Image.Resampling.LANCZOS, box=box), dtype=np.float32)


def scale_uniformly(
    colour: np.ndarray, alpha: np.ndarray, origin: Tuple[float, float], scale: float, size: Tuple[int, int],
) -> Picture:
    """Crops from `origin` (padded photo pixels) and scales both axes by the same factor."""
    box = (origin[0], origin[1], origin[0] + size[0] / scale, origin[1] + size[1] / scale)
    small_alpha = np.clip(resample(alpha, box, size), 0, 1)
    channels = [resample(colour[..., index] * alpha, box, size) for index in range(3)]
    premultiplied = np.stack(channels, axis=-1)
    small_alpha[small_alpha < 1.5 / 255] = 0
    small_colour = np.where(
        small_alpha[..., None] > 0, premultiplied / np.maximum(small_alpha, 1 / 255)[..., None], 0
    )
    return Picture(np.clip(small_colour, 0, 255), small_alpha)
