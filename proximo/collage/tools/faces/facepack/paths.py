"""Where everything lives, and which players the pack covers."""

import json
import os
import re
from pathlib import Path
from typing import Dict, List, NamedTuple, Optional

TOOL_DIR = Path(__file__).resolve().parents[1]
APP_DIR = TOOL_DIR.parents[2]
REPO_DIR = APP_DIR.parent

# Photos and working files stay outside the git repository. Set FACES_SRC to move them.
SOURCE_DIR = Path(os.environ.get("FACES_SRC", str(REPO_DIR.parent / "art-src" / "faces")))
RAW_DIR = SOURCE_DIR / "raw"
WORK_DIR = SOURCE_DIR / "work"
SHEET_DIR = SOURCE_DIR / "sheets"
MODEL_DIR = SOURCE_DIR / "models"
DOWNLOAD_STATE = SOURCE_DIR / "download.json"

OUTPUT_DIR = APP_DIR / "public" / "collage" / "faces"
OVERRIDES_FILE = TOOL_DIR / "overrides.json"
NOTES_FILE = TOOL_DIR / "photos.json"

SAFE_ID = re.compile(r"^[a-z0-9][a-z0-9-]*$")


class Player(NamedTuple):
    """One guessable player."""

    player_id: str
    name: str
    nba_id: Optional[str]


def read_json(path: Path) -> Dict[str, object]:
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def load_overrides() -> Dict[str, Dict[str, object]]:
    """Hand corrections, keyed by player id. A missing file means there are none."""
    if not OVERRIDES_FILE.exists():
        return {}
    return read_json(OVERRIDES_FILE)["players"]  # type: ignore[return-value]


def load_photo_notes() -> Dict[str, Dict[str, object]]:
    """The photos somebody looked at one by one. They are kept at full size."""
    return read_json(NOTES_FILE)["photos"]  # type: ignore[return-value]


def load_players() -> List[Player]:
    """Every guessable player, in the order of the game's own search index."""
    index = read_json(APP_DIR / "public" / "data" / "search-index.json")
    pack = read_json(APP_DIR / "data" / "pack" / "pack.json")
    nba_ids = {entry["id"]: entry.get("nbaId") for entry in pack["players"]}  # type: ignore[index,union-attr]
    overrides = load_overrides()
    players = []
    for item in index["items"]:  # type: ignore[union-attr]
        player_id = item["id"]  # type: ignore[index]
        if not SAFE_ID.match(player_id):
            raise ValueError(f"unsafe player id {player_id!r}")
        nba_id = overrides.get(player_id, {}).get("nbaId") or nba_ids.get(player_id)
        if nba_id is not None and not str(nba_id).isdigit():
            raise ValueError(f"unsafe photo id {nba_id!r} for {player_id}")
        players.append(Player(player_id, item["n"], str(nba_id) if nba_id else None))  # type: ignore[index]
    return players


def load_answer_ids() -> List[str]:
    """Players who can be the hidden answer. Their heads get the closest check."""
    pools = read_json(APP_DIR / "data" / "pack" / "answer-pools.json")
    daily = read_json(APP_DIR / "data" / "pack" / "daily-pool.json")
    ordered: Dict[str, None] = {}
    for tier in pools["tiers"].values():  # type: ignore[union-attr]
        for player_id in tier:
            ordered[player_id] = None
    for band in daily["bands"]:  # type: ignore[union-attr]
        for player_id in band:  # type: ignore[union-attr]
            ordered[player_id] = None
    return list(ordered)
