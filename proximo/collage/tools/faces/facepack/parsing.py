"""Labels every pixel of a photo as face, ear, hair, headwear, neck or clothing.

Uses SegFormer-B2 face parsing (MIT licence, https://github.com/yakhyo/face-parsing), which runs
locally in OpenCV. The weights are fetched once and checked against a pinned checksum.
"""

import hashlib
import urllib.request
from multiprocessing import get_context
from pathlib import Path
from typing import Dict, List, Tuple

import cv2
import numpy as np

from .paths import MODEL_DIR, RAW_DIR, WORK_DIR
from .vision import Face

MODEL_URL = "https://github.com/yakhyo/face-parsing/releases/download/weights/segformer_b2.onnx"
MODEL_SHA256 = "4df095146219eea64b344ac0fe1820dcaf8cc80a544d2b0e74ba09d3bd31af44"
MODEL_FILE = MODEL_DIR / "segformer_b2.onnx"
PARSE_DIR = WORK_DIR / "parse"

GROUPS = ("background", "face", "ear", "hair", "headwear", "neck", "clothing")
BACKGROUND, FACE, EAR, HAIR, HEADWEAR, NECK, CLOTHING = range(len(GROUPS))
# Model class -> group. Glasses, brows, eyes, nose and lips are face; earrings are ear.
CLASS_GROUPS = (0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 5, 5, 6, 3, 4)

MODEL_SIZE = 512
MODEL_MEAN = np.array([0.485, 0.456, 0.406], np.float32)
MODEL_DEVIATION = np.array([0.229, 0.224, 0.225], np.float32)
BACKDROP = 205
# Side of the square the model sees, in face heights, whether to mirror it, and its weight.
VIEWS: Tuple[Tuple[float, bool, float], ...] = ((2.5, False, 1.4), (3.1, True, 1.0), (3.9, False, 0.8))
PROCESSES = 4
THREADS = 4


def ensure_model() -> Path:
    """Fetches the weights on first use and refuses a file with another checksum."""
    if not MODEL_FILE.exists():
        MODEL_DIR.mkdir(parents=True, exist_ok=True)
        temporary = MODEL_FILE.with_suffix(".part")
        urllib.request.urlretrieve(MODEL_URL, temporary)
        temporary.replace(MODEL_FILE)
    digest = hashlib.sha256(MODEL_FILE.read_bytes()).hexdigest()
    if digest != MODEL_SHA256:
        raise ValueError(f"{MODEL_FILE} does not match the pinned checksum")
    return MODEL_FILE


def read_photo(player_id: str) -> np.ndarray:
    """The photo as RGBA bytes."""
    photo = cv2.imread(str(RAW_DIR / f"{player_id}.png"), cv2.IMREAD_UNCHANGED)
    if photo is None:
        raise ValueError(f"cannot read the photo of {player_id}")
    if photo.ndim == 2:
        photo = cv2.cvtColor(photo, cv2.COLOR_GRAY2BGRA)
    elif photo.shape[2] == 3:
        photo = cv2.cvtColor(photo, cv2.COLOR_BGR2BGRA)
    return cv2.cvtColor(photo, cv2.COLOR_BGRA2RGBA)


def parse_photo(network: "cv2.dnn.Net", photo: np.ndarray, face: Face) -> np.ndarray:
    """Group probabilities as bytes, shape (groups, height, width), averaged over the views."""
    height, width = photo.shape[:2]
    alpha = photo[..., 3:].astype(np.float32) / 255
    flat = photo[..., :3].astype(np.float32) * alpha + BACKDROP * (1 - alpha)
    total = np.zeros((len(GROUPS), height, width), np.float32)
    weights = np.zeros((height, width), np.float32)
    window = np.pad(np.ones((MODEL_SIZE - 24, MODEL_SIZE - 24), np.float32), 12)
    window = cv2.GaussianBlur(window, (0, 0), 6)
    for side_in_faces, mirrored, weight in VIEWS:
        side = face.height * side_in_faces
        scale = MODEL_SIZE / side
        center_x, center_y = face.eyes[0], face.eyes[1] + face.height * 0.12
        sign = -1.0 if mirrored else 1.0
        transform = np.array([
            [sign * scale, 0, MODEL_SIZE / 2 - sign * center_x * scale],
            [0, scale, MODEL_SIZE / 2 - center_y * scale],
        ], np.float32)
        view = cv2.warpAffine(
            flat, transform, (MODEL_SIZE, MODEL_SIZE), flags=cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_CONSTANT, borderValue=(BACKDROP, BACKDROP, BACKDROP),
        )
        tensor = ((view / 255 - MODEL_MEAN) / MODEL_DEVIATION).transpose(2, 0, 1)[None].astype(np.float32)
        network.setInput(tensor)
        scores = network.forward()[0]
        scores = np.exp(scores - scores.max(axis=0))
        scores /= scores.sum(axis=0)
        grouped = np.zeros((len(GROUPS), MODEL_SIZE, MODEL_SIZE), np.float32)
        for class_index, group in enumerate(CLASS_GROUPS):
            grouped[group] += scores[class_index]
        back = cv2.invertAffineTransform(transform)
        coverage = cv2.warpAffine(window, back, (width, height), flags=cv2.INTER_LINEAR) * weight
        weights += coverage
        for group in range(len(GROUPS)):
            total[group] += coverage * cv2.warpAffine(grouped[group], back, (width, height), flags=cv2.INTER_LINEAR)
    total /= np.maximum(weights, 1e-6)
    total[BACKGROUND][weights < 1e-3] = 1
    return np.clip(total * 255 + 0.5, 0, 255).astype(np.uint8)


def parse_file(player_id: str) -> Path:
    return PARSE_DIR / f"{player_id}.npz"


def read_parse(player_id: str) -> np.ndarray:
    with np.load(parse_file(player_id), allow_pickle=False) as stored:
        return stored["groups"]


def parse_some(task: Tuple[List[str], Dict[str, Face]]) -> int:
    """Worker: parses its share of the photos."""
    player_ids, faces = task
    cv2.setNumThreads(THREADS)
    network = cv2.dnn.readNetFromONNX(str(MODEL_FILE))
    for player_id in player_ids:
        groups = parse_photo(network, read_photo(player_id), faces[player_id])
        temporary = PARSE_DIR / f"{player_id}.part.npz"
        np.savez_compressed(temporary, groups=groups)
        temporary.replace(parse_file(player_id))
    return len(player_ids)


def parse_all(faces: Dict[str, Face]) -> int:
    """Parses every photo that has no result yet, or whose photo changed since."""
    ensure_model()
    PARSE_DIR.mkdir(parents=True, exist_ok=True)
    waiting = []
    for player_id in sorted(faces):
        stored = parse_file(player_id)
        if not stored.exists() or stored.stat().st_mtime < (RAW_DIR / f"{player_id}.png").stat().st_mtime:
            waiting.append(player_id)
    if not waiting:
        return 0
    chunks = [waiting[start:start + 12] for start in range(0, len(waiting), 12)]
    tasks = [(chunk, {player_id: faces[player_id] for player_id in chunk}) for chunk in chunks]
    done = 0
    with get_context("spawn").Pool(PROCESSES) as pool:
        for count in pool.imap_unordered(parse_some, tasks):
            done += count
            if done % 240 < 12:
                print(f"  parsed {done} of {len(waiting)}", flush=True)
    return done
