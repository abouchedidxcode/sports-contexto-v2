"""Builds the face pack: photos in, cut-out paper heads and faces.json out. See README.md."""

import argparse
import sys
from pathlib import Path
from typing import List, Optional

sys.path.insert(0, str(Path(__file__).resolve().parent))

from facepack import check, download, index, pack, parsing, sheets, vision  # noqa: E402
from facepack.paths import SHEET_DIR, load_answer_ids, load_photo_notes, load_players  # noqa: E402

STEPS = ("download", "faces", "parse", "heads", "index", "check", "sheets")


def say(text: str) -> None:
    sys.stdout.write(text + "\n")
    sys.stdout.flush()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--only", nargs="+", metavar="PLAYER", help="just these heads")
    group.add_argument("--set", action="store_true", dest="noted", help="just the players in photos.json")
    parser.add_argument("--steps", nargs="+", choices=STEPS, default=list(STEPS[:-1]), help="run just these steps")
    options = parser.parse_args()
    steps: List[str] = options.steps
    only: Optional[List[str]] = sorted(load_photo_notes()) if options.noted else options.only
    if only == []:
        say("photos.json names nobody")
        return 2
    players = load_players()
    everyone = {player.player_id for player in players}
    chosen = set(only or everyone)
    unknown = sorted(chosen - everyone)
    if unknown:
        say(f"no such player: {', '.join(unknown)}")
        return 2
    if "download" in steps:
        say(f"photos: {download.download_all([player for player in players if player.player_id in chosen])}")
    faces = vision.find_faces() if "faces" in steps else vision.read_faces()
    if "parse" in steps:
        say(f"parsed: {parsing.parse_all({name: face for name, face in faces.items() if name in chosen})}")
    if "heads" in steps:
        built = {} if only is None else index.load_built()
        built.update(pack.build_heads(faces, only))
        index.save_built(built)
        say(f"heads: {len(built)} in the pack")
    if "index" in steps:
        written = index.write_index(players, index.load_built())
        say(f"faces.json {written['v']}: {len(written['items'])} heads, {len(written['missing'])} without a photo")
    if "sheets" in steps:
        items = index.read_index()["items"]
        close = only or [player_id for player_id in load_answer_ids() if player_id in items]
        made = sheets.write_overview(SHEET_DIR, sorted(items), items) if only is None else []
        made += sheets.write_closeups(SHEET_DIR, close, items, "close")
        say(f"sheets: {len(made)} in {SHEET_DIR}")
    if "check" in steps:
        faults = check.check_pack(players, index.read_index())
        say("\n".join(faults) if faults else "check: no faults")
        return 1 if faults else 0
    return 0


if __name__ == "__main__":
    sys.exit(main())
