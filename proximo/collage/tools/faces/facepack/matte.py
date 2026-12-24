"""Edge cleaning and uniform scaling. The inside of the face is never changed."""

from typing import NamedTuple, Tuple

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

from .cutting import disc

EDGE_PIXELS = 3.0  # photo pixels at the rim whose colour may come from the old background
PADDING = 160


class Picture(NamedTuple):
    """A scaled cut-out. Colour is 0 to 255 and not premultiplied, alpha is 0 to 1."""

    colour: np.ndarray
    alpha: np.ndarray


def tighten(alpha: np.ndarray) -> np.ndarray:
    """Pulls the soft rim in by about half a pixel, which drops the faint outer fringe."""
    return np.clip((alpha - 0.3) / 0.62, 0, 1)


def clean_rim(colour: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Gives the outermost pixels the colour found just inside them, so no old background glows."""
    core = cv2.erode((alpha > 0.97).astype(np.uint8), disc(2)).astype(bool)
    if not core.any():
        return colour
    distance, nearest = ndimage.distance_transform_edt(~core, return_indices=True)
    rim = (alpha > 0) & ~core
    weight = core.astype(np.float32)
    near = cv2.GaussianBlur(weight, (0, 0), 2.0)
    mean = cv2.GaussianBlur(colour * weight[..., None], (0, 0), 2.0) / np.maximum(near, 1e-4)[..., None]
    copied = colour[nearest[0], nearest[1]]
    inner = np.where((near > 0.02)[..., None], mean, copied)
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
