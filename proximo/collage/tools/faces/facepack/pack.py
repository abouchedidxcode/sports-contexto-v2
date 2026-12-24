"""Turns every photo into a finished head: covered logos, clean edges, common size, small file."""

import hashlib
import io
from multiprocessing import get_context
from typing import Dict, List, NamedTuple, Optional, Tuple

import cv2
import numpy as np
from PIL import Image

from .cutting import Cut, cut_head
from .marks import cover_marks
from .matte import PADDING, fill_hidden, prepare, resample, scale_uniformly
from .outline import BORDER, encode, scissor_outline
from .parsing import parse_file, read_parse, read_photo
from .paths import OUTPUT_DIR, load_overrides, load_photo_notes
from .skin import Skin, measure_skin
from .vision import Face

FACE_HEIGHT = 146  # eyes to chin in an ordinary finished picture, in pixels. No photo is ever enlarged
SPARE = 3  # rows of photo kept below the scissor cut, so no gap can show
QUALITIES = (84, 80, 76, 72, 68, 62)
SIZE_GOAL = 25_000
# Photos with a note in photos.json keep every pixel they have: the reveal shows them large.
FULL_QUALITIES = (93, 91, 89, 86, 82)
FULL_SIZE_GOAL = 88_000
COVER_LOGOS = True  # league and maker logos on headbands; False leaves the photo as it is
PROCESSES = 10

Item = List[object]


class Head(NamedTuple):
    """One finished head before it is written. Points are in picture pixels."""

    pixels: np.ndarray  # RGBA bytes
    outline: np.ndarray
    neck: np.ndarray  # where the neck meets the shoulders
    neck_width: float
    chin: np.ndarray
    face_height: float
    tilt: float
    skin: Skin


def encode_webp(pixels: np.ndarray, full: bool) -> bytes:
    """The best quality that keeps the file under the size goal."""
    image = Image.fromarray(fill_hidden(pixels), "RGBA")
    data = b""
    for quality in FULL_QUALITIES if full else QUALITIES:
        buffer = io.BytesIO()
        image.save(buffer, "WEBP", quality=quality, method=6, alpha_quality=100, exact=True)
        data = buffer.getvalue()
        if len(data) <= (FULL_SIZE_GOAL if full else SIZE_GOAL):
            break
    return data


def finish_head(
    player_id: str, photo: np.ndarray, cut: Cut, face: Face, override: Dict[str, object], full: bool,
) -> Head:
    """Scales the cut-out, or keeps its full size, and draws its paper border."""
    colour, alpha = prepare(photo, cut.mask)
    scale = 1.0 if full else min(FACE_HEIGHT / face.height * float(override.get("scale", 1.0)), 1.0)
    rows = np.flatnonzero((alpha > 0.3).any(axis=1))
    columns = np.flatnonzero((alpha > 0.3).any(axis=0))
    border = BORDER * (rows[-1] - rows[0] + 1) * scale
    margin = border * 1.6 + 3
    # Whole photo pixels, so a picture at full size is a plain crop and stays perfectly sharp.
    origin = np.floor(np.array([columns[0] - margin / scale, rows[0] - margin / scale]))
    size = (
        int(np.ceil((columns[-1] + 1 - origin[0]) * scale + margin)),
        int(np.ceil((rows[-1] + 1 - origin[1]) * scale + margin)),
    )
    picture = scale_uniformly(colour, alpha, (origin[0], origin[1]), scale, size)
    box = (origin[0], origin[1], origin[0] + size[0] / scale, origin[1] + size[1] / scale)
    skin = resample(np.pad(cut.skin, PADDING), box, size) > 0.5

    def place(point: np.ndarray) -> np.ndarray:
        return (np.asarray(point, dtype=float) + PADDING - origin) * scale

    across = (np.arange(size[0]) + 0.5) / scale + origin[0] - PADDING
    floor = (cut.line.row_at(across) + PADDING - origin[1]) * scale
    outline = scissor_outline(picture.alpha, skin, border, player_id, floor)
    corner = np.floor(outline.min(axis=0)).astype(int).clip(0)
    right, bottom = np.minimum(np.ceil(outline.max(axis=0)).astype(int) + SPARE, size)
    pixels = np.dstack([picture.colour, picture.alpha * 255])[corner[1]:bottom, corner[0]:right]
    # Where the neck grows out of the shoulders: the cut, or a point below a photo that ends too early.
    root = np.array(override.get("pin", (cut.line.middle_x, cut.line.bottom)), dtype=float)
    return Head(
        pixels=np.round(pixels).astype(np.uint8), outline=outline - corner, neck=place(root) - corner,
        neck_width=cut.line.half_width * 2 * scale, chin=place(face.chin) - corner, face_height=face.height * scale,
        tilt=float(override.get("tilt", face.tilt)), skin=measure_skin(photo, cut.labels, cut.mask > 0.9, face),
    )


def describe(head: Head, seen: Dict[str, object]) -> Item:
    """The compact record of one head. The README explains every value."""
    height, width = head.pixels.shape[:2]

    def share(point: np.ndarray) -> List[float]:
        return [round(float(point[0]) / width, 3), round(float(point[1]) / height, 3)]

    return [
        width, height, round(float(head.neck[0])), round(float(head.neck[1])), round(head.neck_width),
        round(head.face_height), round(head.tilt, 1), head.skin.tone, encode(head.outline, (width, height)),
        {
            "mono": head.skin.mono, "chin": share(head.chin), "neck": share(head.neck),
            "neckWidth": round(head.neck_width / width, 3),
            **{key: seen[key] for key in ("age", "season") if key in seen},
        },
    ]


class Built(NamedTuple):
    """What one worker reports back."""

    player_id: str
    item: Item
    size: int
    digest: str
    note: Dict[str, object]


def build_one(task: Tuple[str, Face, Dict[str, object], Optional[Dict[str, object]]]) -> Built:
    player_id, face, override, seen = task
    cv2.setNumThreads(1)
    photo = read_photo(player_id)
    cut = cut_head(player_id, photo, read_parse(player_id), face, override)
    covered = 0
    if COVER_LOGOS:
        corners, search = override.get("marks", ()), bool(override.get("findMarks", True))
        photo, covered = cover_marks(photo, cut.labels, face, corners, search)
    head = finish_head(player_id, photo, cut, face, override, seen is not None)
    data = encode_webp(head.pixels, seen is not None)
    (OUTPUT_DIR / f"{player_id}.webp").write_bytes(data)
    note = {"depth": round(cut.depth, 2), "covered": covered, "noSkin": head.skin.reason}
    return Built(player_id, describe(head, seen or {}), len(data), hashlib.sha256(data).hexdigest(), note)


def build_heads(faces: Dict[str, Face], only: Optional[List[str]] = None) -> Dict[str, Built]:
    """Cuts all heads, or just the named ones."""
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    overrides, notes = load_overrides(), load_photo_notes()
    tasks = [
        (player_id, faces[player_id], overrides.get(player_id, {}), notes.get(player_id))
        for player_id in sorted(only or faces)
        if parse_file(player_id).exists() and not overrides.get(player_id, {}).get("skip")
    ]
    with get_context("spawn").Pool(PROCESSES) as pool:
        return {built.player_id: built for built in pool.imap_unordered(build_one, tasks, chunksize=4)}
