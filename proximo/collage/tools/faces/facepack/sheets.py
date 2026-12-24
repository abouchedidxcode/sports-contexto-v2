"""Contact sheets of finished heads, drawn from the files the game will load."""

from pathlib import Path
from typing import Dict, List, Sequence, Tuple

import cv2
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

from .outline import decode
from .paths import OUTPUT_DIR

CREAM = (244, 236, 217)
BACKDROP = (118, 146, 158)
INK = (24, 22, 20)
Item = Sequence[object]


def draw_head(name: str, item: Item, scale: float) -> Tuple[Image.Image, Tuple[float, float]]:
    """The head on its paper border with a small shadow. Returns the picture and its neck point."""
    width, height, neck_x, neck_y = (float(value) for value in item[:4])  # type: ignore[arg-type]
    size = (max(1, round(width * scale)), max(1, round(height * scale)))
    photo = Image.open(OUTPUT_DIR / f"{name}.webp").convert("RGBa").resize(size, Image.Resampling.LANCZOS)
    corners = decode(str(item[8]), (4 * size[0], 4 * size[1]))
    paper = Image.new("L", (4 * size[0], 4 * size[1]), 0)
    ImageDraw.Draw(paper).polygon([tuple(corner) for corner in corners], fill=255)
    paper = paper.resize(size, Image.Resampling.LANCZOS)
    tile = Image.new("RGBA", (size[0] + 12, size[1] + 12), (0, 0, 0, 0))
    shadow = Image.new("L", tile.size, 0)
    shadow.paste(paper, (4, 5))
    shadow = shadow.filter(ImageFilter.GaussianBlur(2.5)).point(lambda value: int(value * 0.45))
    tile.paste((0, 0, 0, 255), (0, 0), shadow)
    tile.paste(CREAM + (255,), (0, 0), paper)
    printed = photo.convert("RGBA")
    printed.putalpha(ImageChops.multiply(printed.getchannel("A"), paper))
    tile.alpha_composite(printed, (0, 0))
    return tile, (neck_x * scale, neck_y * scale)


def write_sheet(
    path: Path, names: List[str], items: Dict[str, Item], columns: int, cell: Tuple[int, int],
    face_pixels: float, marks: bool = False,
) -> None:
    """Draws heads at one common face size, all standing on their neck points."""
    rows = -(-len(names) // columns)
    sheet = Image.new("RGB", (columns * cell[0], rows * cell[1]), BACKDROP)
    pen = ImageDraw.Draw(sheet)
    for index, name in enumerate(names):
        item = items[name]
        left, top = index % columns * cell[0], index // columns * cell[1]
        tile, neck = draw_head(name, item, face_pixels / float(item[5]))  # type: ignore[arg-type]
        anchor = (left + cell[0] / 2, top + cell[1] - 14 - face_pixels * 0.22)
        corner = (round(anchor[0] - neck[0]), round(anchor[1] - neck[1]))
        sheet.paste(tile, corner, tile)
        if marks:
            half = float(item[4]) * face_pixels / float(item[5]) / 2  # type: ignore[arg-type]
            pen.line([(anchor[0] - half, anchor[1]), (anchor[0] + half, anchor[1])], fill=(255, 0, 80))
        pen.text((left + 3, top + cell[1] - 12), name[: cell[0] // 6], fill=INK)
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(path)


def write_overview(folder: Path, names: List[str], items: Dict[str, Item], prefix: str = "all") -> List[Path]:
    """All heads, 12 by 10 to a sheet."""
    paths = []
    for start in range(0, len(names), 120):
        path = folder / f"{prefix}-{start // 120 + 1:02d}.png"
        write_sheet(path, names[start:start + 120], items, 12, (164, 196), 58)
        paths.append(path)
    return paths


def write_closeups(folder: Path, names: List[str], items: Dict[str, Item], prefix: str) -> List[Path]:
    """Larger heads for the careful check, 7 by 4 to a sheet."""
    paths = []
    for start in range(0, len(names), 28):
        path = folder / f"{prefix}-{start // 28 + 1:02d}.png"
        write_sheet(path, names[start:start + 28], items, 7, (284, 330), 100)
        paths.append(path)
    return paths


def read_picture(name: str) -> np.ndarray:
    return cv2.cvtColor(cv2.imread(str(OUTPUT_DIR / f"{name}.webp"), cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA)
