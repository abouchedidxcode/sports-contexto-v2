"""Measures the skin tone in a photo, and tells black-and-white or tinted photos from colour.

The tone colours the drawn neck, arms and legs, so it has to be the skin as it looks in normal
light: neither the shine on the forehead nor the shaded side of the face. Shine is light that
bounces off the surface and adds the same amount to red, green and blue, so it can be told apart
from the skin's own colour and taken out. What cannot be measured well is reported as unknown
and never guessed.
"""

from typing import NamedTuple, Optional, Tuple

import cv2
import numpy as np

from .parsing import FACE
from .vision import Face

# A black-and-white or toned print has one hue at every brightness. This is how far, in Lab
# units, the hue may stray from that single curve before the photo counts as colour. In the whole
# photo set grey faces stay under 0.1 and the plainest colour photo reaches 2.6.
TONED_SPREAD = 2.2
GREY_CHROMA = 3.0

FEWEST_PIXELS = 600
MOST_LOST = 0.6  # share of the face that may be burnt out or pitch black
BURNT_OUT = 246.0  # darkest channel, 0 to 255
PITCH_BLACK = 14.0  # brightest channel
MIDDLE = (25.0, 60.0)  # percentiles of brightness where skin shows its own colour best
LIT = 62.0  # percentile that stands for evenly lit skin
SHEEN = 30.0  # percentile of the shine that every face has and that stays in the tone
SKIN_HUES = (12.0, 92.0)  # degrees in Lab; outside of this the print has a colour cast
FAINTEST_SKIN = 5.0  # chroma


class Skin(NamedTuple):
    """The measured tone. `tone` is None when the photo does not show it well enough."""

    tone: Optional[str]
    mono: bool
    reason: str  # why there is no tone, for the report


def to_lab(colour: np.ndarray) -> np.ndarray:
    return cv2.cvtColor((colour / 255).astype(np.float32), cv2.COLOR_RGB2Lab)


def to_light(colour: np.ndarray) -> np.ndarray:
    """Screen values 0 to 255 to amounts of light 0 to 1."""
    share = colour.astype(np.float64) / 255
    return np.where(share <= 0.04045, share / 12.92, ((share + 0.055) / 1.055) ** 2.4)


def to_screen(light: np.ndarray) -> np.ndarray:
    light = np.clip(light, 0, 1)
    return 255 * np.where(light <= 0.0031308, light * 12.92, 1.055 * light ** (1 / 2.4) - 0.055)


def colour_spread(photo: np.ndarray, mask: np.ndarray) -> float:
    """How far the hue strays from one curve over brightness, inside the mask."""
    smooth = cv2.GaussianBlur(photo[..., :3].astype(np.float32), (0, 0), 1.5)
    lab = to_lab(smooth)[mask]
    if len(lab) < 100:
        return 99.0
    lab = lab[:: max(1, len(lab) // 20000)].astype(np.float64)
    lightness = lab[:, 0] / 100
    basis = np.stack([np.ones_like(lightness), lightness, lightness ** 2, lightness ** 3], axis=1)
    spread = []
    for channel in (1, 2):
        solution, *_ = np.linalg.lstsq(basis, lab[:, channel], rcond=None)
        spread.append(np.sqrt(np.mean((lab[:, channel] - (basis * solution).sum(axis=1)) ** 2)))
    return float(np.hypot(*spread))


def mean_chroma(photo: np.ndarray, mask: np.ndarray) -> float:
    lab = to_lab(photo[..., :3].astype(np.float32))[mask]
    return float(np.mean(np.hypot(lab[:, 1], lab[:, 2]))) if len(lab) else 0.0


def is_mono(photo: np.ndarray, mask: np.ndarray) -> bool:
    """Grey, or one ink on paper such as sepia."""
    return mean_chroma(photo, mask) < GREY_CHROMA or colour_spread(photo, mask) < TONED_SPREAD


def whole_face(labels: np.ndarray) -> np.ndarray:
    """Everything labelled face, without its rim."""
    return cv2.erode((labels == FACE).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)


def bare_skin(labels: np.ndarray, face: Face) -> np.ndarray:
    """Forehead, temples, nose and cheeks: the face above the mouth without eyes and brows."""
    unit = face.height
    skin = cv2.erode(whole_face(labels).astype(np.uint8), np.ones((3, 3), np.uint8))
    skin[int(face.mouth[1] - 0.12 * unit):] = 0
    for eye in (face.left_eye, face.right_eye):
        cv2.circle(skin, (int(eye[0]), int(eye[1])), int(0.21 * unit), 0, -1)
    for point in face.brows:
        cv2.circle(skin, (int(point[0]), int(point[1])), int(0.08 * unit), 0, -1)
    return skin.astype(bool)


def split_shine(light: np.ndarray) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Skin colour (sums to 1), then how much of it and how much shine is in every pixel."""
    brightness = light.sum(axis=1)
    low, high = np.percentile(brightness, MIDDLE)
    middle = light[(brightness >= low) & (brightness <= high)]
    shares = middle / np.maximum(middle.sum(axis=1, keepdims=True), 1e-6)
    # Shine washes the colour out, so the purer half shows the skin itself.
    pure = shares[shares.min(axis=1) <= np.median(shares.min(axis=1))]
    colour = np.median(pure, axis=0)
    colour = colour / colour.sum()
    # Least squares for pixel = amount * colour + shine * (1, 1, 1), with no negative shine.
    square, mixed = float((colour ** 2).sum()), float(colour.sum())
    with_colour, with_white = (light * colour).sum(axis=1), light.sum(axis=1)
    shine = (square * with_white - mixed * with_colour) / max(3 * square - mixed ** 2, 1e-6)
    shine = np.maximum(shine, 0)
    amount = np.maximum((with_colour - shine * mixed) / square, 0)
    return colour, amount, shine


def measure_skin(photo: np.ndarray, labels: np.ndarray, face: Face) -> Skin:
    """The evenly lit tone of the face, or the reason why it is unknown."""
    # Lips and eyes belong to this test: on a colour photo they differ in hue from the skin.
    mono = is_mono(photo, whole_face(labels))
    skin = bare_skin(labels, face)
    if skin.sum() < FEWEST_PIXELS:
        return Skin(None, mono, "too little bare skin")
    pixels = cv2.GaussianBlur(photo[..., :3].astype(np.float32), (0, 0), 2)[skin]
    lost = (pixels.min(axis=1) > BURNT_OUT) | (pixels.max(axis=1) < PITCH_BLACK)
    if lost.mean() > MOST_LOST:
        return Skin(None, mono, "burnt out or too dark")
    light = to_light(pixels[~lost])
    if mono:
        tone = np.percentile(light, LIT, axis=0)
    else:
        colour, amount, shine = split_shine(light)
        tone = np.percentile(amount, LIT) * colour + np.percentile(shine, SHEEN)
    screen = to_screen(tone)
    if not mono:
        _, green_red, blue_yellow = to_lab(screen.astype(np.float32).reshape(1, 1, 3)).reshape(3)
        hue = float(np.degrees(np.arctan2(blue_yellow, green_red)))
        if np.hypot(green_red, blue_yellow) < FAINTEST_SKIN or not SKIN_HUES[0] <= hue <= SKIN_HUES[1]:
            return Skin(None, False, "colour cast")
    red, green, blue = np.round(screen).astype(int)
    return Skin(f"#{red:02x}{green:02x}{blue:02x}", mono, "")
