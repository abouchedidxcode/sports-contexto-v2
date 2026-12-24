"""
Bakes every sound of the game from code: renders each recipe, lines the takes up in one strip per bank, encodes the strips and writes the
list of where everything is. Same code in, same bytes out.

    python bake.py            bake everything that changed
    python bake.py --check    bake twice in memory and compare, writes nothing
    python bake.py --wav DIR  also write every single take as a wav, for measuring
"""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from scipy import signal as dsp
from scipy.io import wavfile

import soundshop.band  # noqa: F401  (fills the list of recipes)
import soundshop.cues  # noqa: F401
from soundshop.banks import BANKS, LOOPS, Bank
from soundshop.core import RATE, Sound, samples, to_peak
from soundshop.loudness import loudest_at, loudness
from soundshop.takes import RECIPES, bake

APP = Path(__file__).resolve().parents[3]
OUT = APP / "public" / "collage" / "audio"
LIST = APP / "collage" / "audio" / "shelf" / "list.json"
CLICK_AT, FIRST_AT, GAP, SEAM = 0.05, 0.25, 0.05, 0.06
PEAK = -1.5


def one(job: Tuple[str, int]) -> Tuple[str, int, Sound]:
    name, take = job
    return name, take, to_peak(np.asarray(bake(name, take), dtype=np.float64), PEAK)


def everything() -> Dict[str, List[Sound]]:
    jobs = [(name, take) for bank in BANKS.values() for name in bank.sounds for take in range(RECIPES[name].takes)]
    made: Dict[str, List[Sound]] = {}
    with ProcessPoolExecutor() as pool:
        for name, _, sound in pool.map(one, jobs, chunksize=2):
            made.setdefault(name, []).append(sound)
    return made


def strip(bank: Bank, made: Dict[str, List[Sound]]) -> Tuple[Sound, Dict[str, List[List[float]]]]:
    """
    One long sound with everything of a bank in it. A click sits at the head: decoders add a different little silence each, the player
    measures where the click ended up and shifts everything by that. Times in the list are counted from the click.
    """
    parts: List[Sound] = [np.zeros(samples(CLICK_AT)), np.array([0.9, 0.9, -0.5, -0.5, 0.2]), np.zeros(samples(FIRST_AT - CLICK_AT) - 5)]
    where: Dict[str, List[List[float]]] = {}
    at = sum(len(part) for part in parts)
    for name in bank.sounds:
        for sound in made[name]:
            loop = name in LOOPS
            seam = samples(SEAM) if loop else 0
            body = np.concatenate([sound[len(sound) - seam :], sound, sound[:seam]]) if loop else sound
            start = (at + seam) / RATE - CLICK_AT
            where.setdefault(name, []).append([round(start, 5), round(len(sound) / RATE, 5), round(loudness(sound), 1), round(loudest_at(sound), 3)])
            quiet = np.zeros(samples(GAP) + (-(at + len(body) + samples(GAP))) % 4800)
            parts += [body, quiet]
            at += len(body) + len(quiet)
    parts.append(np.zeros(samples(0.1)))
    return np.concatenate(parts), where


def encode(sound: Sound, bank: Bank) -> bytes:
    if bank.rate != RATE:
        sound = dsp.resample_poly(sound, bank.rate // 8000, RATE // 8000, window=("kaiser", 9.0))
    whole = np.clip(np.round(sound * 32767.0), -32768, 32767).astype(np.int16)
    with tempfile.TemporaryDirectory() as folder:
        plain, small = Path(folder) / "strip.wav", Path(folder) / "strip.mp3"
        wavfile.write(plain, bank.rate, whole)
        command = ["ffmpeg", "-v", "error", "-y", "-i", str(plain), "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact"]
        subprocess.run([*command, "-c:a", "libmp3lame", "-q:a", str(bank.quality), "-ac", "1", "-id3v2_version", "0", str(small)], check=True)
        return small.read_bytes()


def build() -> Tuple[Dict[str, object], Dict[str, bytes], Dict[str, List[Sound]]]:
    made = everything()
    banks, sounds, files = [], {}, {}
    for number, (name, bank) in enumerate(BANKS.items()):
        whole, where = strip(bank, made)
        data = encode(whole, bank)
        file = f"{name}.{hashlib.sha256(data).hexdigest()[:10]}.mp3"
        files[file] = data
        banks.append({"name": name, "file": file, "bytes": len(data), "seconds": round(len(whole) / RATE, 3), "rate": bank.rate})
        for sound, takes in where.items():
            notes = RECIPES[sound].notes
            sounds[sound] = {"bank": number, "takes": takes, "notes": list(notes or ())}
    return {"click": CLICK_AT, "banks": banks, "sounds": sounds}, files, made


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--wav", type=Path)
    wanted = parser.parse_args()
    table, files, made = build()
    if wanted.check:
        again, files_again, _ = build()
        same = table == again and files == files_again
        print("same bytes twice" if same else "the two bakes differ")
        sys.exit(0 if same else 1)
    OUT.mkdir(parents=True, exist_ok=True)
    LIST.parent.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.mp3"):
        if old.name not in files:
            old.unlink()
    for file, data in files.items():
        (OUT / file).write_bytes(data)
    lines = [f'  "{name}": {json.dumps(entry)}' for name, entry in table["sounds"].items()]  # type: ignore[attr-defined]
    LIST.write_text("{\n" + f'"click": {table["click"]},\n"banks": {json.dumps(table["banks"], indent=1)},\n"sounds": {{\n' + ",\n".join(lines) + "\n}\n}\n")
    if wanted.wav:
        for name, takes in made.items():
            for number, sound in enumerate(takes):
                target = wanted.wav / name / f"{number}.wav"
                target.parent.mkdir(parents=True, exist_ok=True)
                wavfile.write(target, RATE, np.round(np.clip(sound, -1, 1) * 32767).astype(np.int16))
    total = 0
    for bank in table["banks"]:  # type: ignore[attr-defined]
        total += bank["bytes"]
        print(f'{bank["name"]:8s} {bank["bytes"] / 1000:7.1f} KB  {bank["seconds"]:6.1f} s')
    print(f"{'total':8s} {total / 1000:7.1f} KB")


if __name__ == "__main__":
    main()
