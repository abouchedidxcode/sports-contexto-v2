"""Remembers what was built and writes faces.json."""

import hashlib
import json
from typing import Dict, List

from .pack import Built
from .paths import OUTPUT_DIR, WORK_DIR, Player, read_json

CACHE = WORK_DIR / "built.json"
INDEX = OUTPUT_DIR / "faces.json"


def load_built() -> Dict[str, Built]:
    """What earlier runs built, so a few heads can be rebuilt without all the others."""
    if not CACHE.exists():
        return {}
    return {player_id: Built(*values) for player_id, values in read_json(CACHE).items()}  # type: ignore[misc]


def save_built(built: Dict[str, Built]) -> None:
    CACHE.write_text(json.dumps(built, separators=(",", ":")), encoding="utf-8")


def write_index(players: List[Player], heads: Dict[str, Built]) -> Dict[str, object]:
    """Writes faces.json. The version changes exactly when a picture or a number changes."""
    ids = [player.player_id for player in players]
    known = [player_id for player_id in ids if player_id in heads]
    content = {
        "items": {player_id: heads[player_id].item for player_id in known},
        "missing": [player_id for player_id in ids if player_id not in heads],
    }
    fingerprint = json.dumps([content, [heads[player_id].digest for player_id in known]], sort_keys=True).encode()
    index = {"v": hashlib.sha256(fingerprint).hexdigest()[:12], **content}
    INDEX.write_text(json.dumps(index, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    return index


def read_index() -> Dict[str, object]:
    return read_json(INDEX)
