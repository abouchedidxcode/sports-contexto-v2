"""Measures the skin tone in a photo, and tells black-and-white or tinted photos from colour.

The tone colours the drawn shoulders, arms and legs, so head and body have to read as one person.
What the eye compares is the whole of the skin it can see, on the face and on the neck: so that is
what is averaged, as amounts of light, without glare, deep shadow and beard. What cannot be
measured well is reported as unknown and never guessed.
"""

from typing import NamedTuple, Optional, Tuple

import cv2
import numpy as np

from .parsing import FACE, NECK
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
# Percentiles of brightness that count. The neck lies under a jaw, often with a beard on it.
FACE_LIGHT = (12.0, 95.0)
NECK_LIGHT = (30.0, 97.0)
NECK_SHARE = 0.4  # of the tone, the rest comes from the face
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


def bare_neck(labels: np.ndarray, kept: np.ndarray, face: Face) -> np.ndarray:
    """The neck below the chin, as far as it stays in the cut-out."""
    neck = cv2.erode(((labels == NECK) & kept).astype(np.uint8), np.ones((9, 9), np.uint8))
    neck[: int(face.chin[1])] = 0
    return neck.astype(bool)


def average(light: np.ndarray, band: Tuple[float, float]) -> np.ndarray:
    """Mean colour of the pixels whose brightness lies within a band of percentiles."""
    brightness = light.sum(axis=1)
    low, high = np.percentile(brightness, band)
    return light[(brightness >= low) & (brightness <= high)].mean(axis=0)


def measure_skin(photo: np.ndarray, labels: np.ndarray, kept: np.ndarray, face: Face) -> Skin:
    """The tone of face and neck together, or the reason why it is unknown."""
    # Lips and eyes belong to this test: on a colour photo they differ in hue from the skin.
    mono = is_mono(photo, whole_face(labels))
    skin = bare_skin(labels, face)
    if skin.sum() < FEWEST_PIXELS:
        return Skin(None, mono, "too little bare skin")
    smooth = cv2.GaussianBlur(photo[..., :3].astype(np.float32), (0, 0), 2)
    pixels = smooth[skin]
    lost = (pixels.min(axis=1) > BURNT_OUT) | (pixels.max(axis=1) < PITCH_BLACK)
    if lost.mean() > MOST_LOST:
        return Skin(None, mono, "burnt out or too dark")
    lab = to_lab(to_screen(average(to_light(pixels[~lost]), FACE_LIGHT)).reshape(1, 1, 3))
    neck = bare_neck(labels, kept, face)
    if neck.sum() >= FEWEST_PIXELS:
        beside = to_lab(to_screen(average(to_light(smooth[neck]), NECK_LIGHT)).reshape(1, 1, 3))
        lab = (1 - NECK_SHARE) * lab + NECK_SHARE * beside
    _, green_red, blue_yellow = lab.reshape(3)
    hue = float(np.degrees(np.arctan2(blue_yellow, green_red)))
    if not mono and (np.hypot(green_red, blue_yellow) < FAINTEST_SKIN or not SKIN_HUES[0] <= hue <= SKIN_HUES[1]):
        return Skin(None, False, "colour cast")
    screen = np.clip(cv2.cvtColor(lab.astype(np.float32), cv2.COLOR_Lab2RGB).reshape(3) * 255, 0, 255)
    red, green, blue = np.round(screen).astype(int)
    return Skin(f"#{red:02x}{green:02x}{blue:02x}", mono, "")
