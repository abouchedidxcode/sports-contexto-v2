"""Runs the Swift landmark reader and turns its output into plain face measurements."""

import json
import subprocess
from typing import Dict, NamedTuple

import numpy as np

from .paths import RAW_DIR, TOOL_DIR, WORK_DIR

LANDMARK_SOURCE = TOOL_DIR / "landmarks.swift"
LANDMARK_BINARY = WORK_DIR / "landmarks"
LANDMARK_FILE = WORK_DIR / "landmarks.jsonl"

# Eyes-to-chin over eyes-to-mouth and over eye distance, medians over the whole photo set.
CHIN_PER_MOUTH = 1.827
CHIN_PER_EYES = 1.928


class Face(NamedTuple):
    """One face in photo pixels, y down."""

    eyes: np.ndarray  # midpoint between the eyes
    left_eye: np.ndarray
    right_eye: np.ndarray
    mouth: np.ndarray
    chin: np.ndarray
    contour: np.ndarray
    brows: np.ndarray
    nose: np.ndarray
    height: float  # eyes to chin, steadied against beards and open mouths
    tilt: float  # degrees, positive when the head leans clockwise in the picture
    yaw: float  # degrees, positive when the face looks to the picture's right


def measure(entry: Dict[str, object]) -> Face:
    """Reduces the landmark points of the largest face to the numbers the cut needs."""
    found = max(entry["faces"], key=lambda item: item["box"][2])  # type: ignore[call-overload,index]
    left_eye = np.mean(found["leftEye"], axis=0)
    right_eye = np.mean(found["rightEye"], axis=0)
    eyes = (left_eye + right_eye) / 2
    contour = np.array(found["contour"], dtype=float)
    chin = contour[len(contour) // 2]
    mouth = np.mean(found["lips"], axis=0)
    to_chin = float(np.linalg.norm(chin - eyes))
    to_mouth = float(np.linalg.norm(mouth - eyes)) * CHIN_PER_MOUTH
    between_eyes = float(np.linalg.norm(right_eye - left_eye)) * CHIN_PER_EYES
    yaw = float(found.get("yaw", 0.0))
    # Eye distance shrinks when the head turns, so it only votes on faces seen from the front.
    votes = [to_chin, to_chin, to_mouth]
    if abs(yaw) < 10:
        votes.append(between_eyes)
    eye_tilt = np.degrees(np.arctan2(right_eye[1] - left_eye[1], right_eye[0] - left_eye[0]))
    axis = mouth - eyes
    axis_tilt = np.degrees(np.arctan2(-axis[0], axis[1]))
    turn = min(abs(yaw) / 30, 1.0)
    tilt = (1 - 0.35 * turn) * eye_tilt + 0.35 * turn * axis_tilt if abs(yaw) > 10 else (eye_tilt + axis_tilt) / 2
    return Face(
        eyes=eyes, left_eye=left_eye, right_eye=right_eye, mouth=mouth, chin=chin, contour=contour,
        brows=np.array(found["leftBrow"] + found["rightBrow"], dtype=float),
        nose=np.array(found["nose"], dtype=float),
        height=float(np.mean(votes)), tilt=float(tilt), yaw=yaw,
    )


def find_faces() -> Dict[str, Face]:
    """Compiles the reader when needed, runs it on every photo and returns the measurements."""
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    if not LANDMARK_BINARY.exists() or LANDMARK_BINARY.stat().st_mtime < LANDMARK_SOURCE.stat().st_mtime:
        subprocess.run(["swiftc", "-O", "-o", str(LANDMARK_BINARY), str(LANDMARK_SOURCE)], check=True)
    subprocess.run(
        [str(LANDMARK_BINARY), str(RAW_DIR), str(LANDMARK_FILE)], check=True, stderr=subprocess.DEVNULL
    )
    return read_faces()


def read_faces() -> Dict[str, Face]:
    faces = {}
    with open(LANDMARK_FILE, encoding="utf-8") as handle:
        for line in handle:
            entry = json.loads(line)
            if entry.get("faces"):
                faces[entry["id"]] = measure(entry)
    return faces
