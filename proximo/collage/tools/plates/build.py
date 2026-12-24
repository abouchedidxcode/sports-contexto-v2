"""Run with tools-venv/bin/python -B and no arguments to rebuild from PNG masters."""
from json import dumps
from anchors import POSES
from crowd import ROWS, strip
from press import OUT, plate


def write_manifest(stem, entries):
    (OUT / (stem + ".json")).write_text(dumps(entries, separators=(",",":")) + "\n")


if __name__ == "__main__":
    bodies = {name: plate(name, pins) for name,pins in POSES.items()}
    crowd = {name: strip(name) for name in ROWS}
    write_manifest("bodies",bodies)
    write_manifest("crowd",crowd)

