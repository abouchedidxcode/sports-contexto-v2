"""Download the headshots politely: few at a time, with pauses, retries and resume."""

import hashlib
import json
import random
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from typing import Dict, List, Optional

from .paths import DOWNLOAD_STATE, RAW_DIR, SOURCE_DIR, Player

PHOTO_URL = "https://cdn.nba.com/headshots/nba/latest/1040x760/{nba_id}.png"
UNKNOWN_ID = "999999999"
USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)
WORKERS = 4
PAUSE_SECONDS = 0.35
MAX_ATTEMPTS = 5
MAX_BYTES = 6_000_000
REFUSALS_BEFORE_STOP = 5
REFUSAL_CODES = (401, 403, 429)
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


class ServerRefused(RuntimeError):
    """The server keeps saying no, so the run stops instead of pushing on."""


class Downloader:
    """Fetches photos and remembers what each address returned."""

    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.stop = threading.Event()
        self.refusals = 0
        self.state: Dict[str, Dict[str, object]] = {}
        if DOWNLOAD_STATE.exists():
            self.state = json.loads(DOWNLOAD_STATE.read_text(encoding="utf-8"))
        self.placeholder_hash = ""

    def fetch(self, nba_id: str) -> bytes:
        """One photo, retried with growing pauses."""
        last_error: Optional[Exception] = None
        for attempt in range(MAX_ATTEMPTS):
            if self.stop.is_set():
                raise ServerRefused("stopped")
            try:
                request = urllib.request.Request(
                    PHOTO_URL.format(nba_id=nba_id),
                    headers={"User-Agent": USER_AGENT, "Accept": "image/png,image/*;q=0.8"},
                )
                with urllib.request.urlopen(request, timeout=30) as response:
                    body = response.read(MAX_BYTES + 1)
                if len(body) > MAX_BYTES or not body.startswith(PNG_SIGNATURE) or b"IEND" not in body[-16:]:
                    raise ValueError("not a complete PNG")
                with self.lock:
                    self.refusals = 0
                return body
            except urllib.error.HTTPError as error:
                last_error = error
                if error.code == 404:
                    raise
                if error.code in REFUSAL_CODES:
                    self.note_refusal(error.code)
            except (urllib.error.URLError, TimeoutError, ValueError, ConnectionError) as error:
                last_error = error
            time.sleep((2 ** attempt) * 1.5 + random.random())
        raise RuntimeError(f"gave up after {MAX_ATTEMPTS} attempts: {last_error}")

    def note_refusal(self, code: int) -> None:
        with self.lock:
            self.refusals += 1
            if self.refusals >= REFUSALS_BEFORE_STOP:
                self.stop.set()
                raise ServerRefused(f"the photo server refused {self.refusals} requests in a row (HTTP {code})")

    def save_state(self) -> None:
        temporary = DOWNLOAD_STATE.with_suffix(".tmp")
        temporary.write_text(json.dumps(self.state, indent=0, sort_keys=True), encoding="utf-8")
        temporary.replace(DOWNLOAD_STATE)

    def is_done(self, player: Player) -> bool:
        entry = self.state.get(player.player_id)
        if not entry or entry.get("nbaId") != player.nba_id:
            return False
        if entry["status"] == "photo":
            return (RAW_DIR / f"{player.player_id}.png").exists()
        return entry["status"] in ("placeholder", "absent")

    def take(self, player: Player) -> None:
        """Fetch one player and record the result."""
        if self.stop.is_set() or player.nba_id is None:
            return
        entry: Dict[str, object] = {"nbaId": player.nba_id}
        try:
            body = self.fetch(player.nba_id)
            digest = hashlib.sha256(body).hexdigest()
            entry.update(bytes=len(body), sha256=digest)
            if digest == self.placeholder_hash:
                entry["status"] = "placeholder"
            else:
                target = RAW_DIR / f"{player.player_id}.png"
                temporary = target.with_suffix(".part")
                temporary.write_bytes(body)
                temporary.replace(target)
                entry["status"] = "photo"
        except urllib.error.HTTPError as error:
            entry.update(status="absent", code=error.code)
        except ServerRefused:
            return
        except RuntimeError as error:
            entry.update(status="error", reason=str(error))
        with self.lock:
            self.state[player.player_id] = entry
            if len(self.state) % 50 == 0:
                self.save_state()
        time.sleep(PAUSE_SECONDS)


def download_all(players: List[Player]) -> Dict[str, int]:
    """Fetch what is still missing. Returns how many ended in each state."""
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    downloader = Downloader()
    placeholder = downloader.fetch(UNKNOWN_ID)
    (SOURCE_DIR / "placeholder.png").write_bytes(placeholder)
    downloader.placeholder_hash = hashlib.sha256(placeholder).hexdigest()
    waiting = [player for player in players if player.nba_id and not downloader.is_done(player)]
    print(f"photos to fetch: {len(waiting)} of {len(players)}", flush=True)
    try:
        with ThreadPoolExecutor(max_workers=WORKERS) as pool:
            for count, _ in enumerate(pool.map(downloader.take, waiting), start=1):
                if count % 200 == 0:
                    print(f"  {count} done", flush=True)
    finally:
        downloader.save_state()
    if downloader.stop.is_set():
        raise ServerRefused("the photo server started refusing; run again later to resume")
    totals: Dict[str, int] = {}
    for entry in downloader.state.values():
        totals[str(entry["status"])] = totals.get(str(entry["status"]), 0) + 1
    return totals
