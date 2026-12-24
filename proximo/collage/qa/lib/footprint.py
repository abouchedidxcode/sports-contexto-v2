"""Memory of running processes, the number macOS and iOS themselves act on (physical footprint).

usage: footprint.py <milliseconds between readings> <pid> [pid ...]
Prints one JSON line a reading: {"at": epoch ms, "<pid>": bytes, ...}. A process that is gone is left out. Ends when all are gone or its input closes.
"""
import ctypes
import json
import select
import sys
import time

FOOTPRINT = 7  # place of ri_phys_footprint among the 64-bit fields after the 16 bytes of uuid
FLAVOR = 4
SIZE = 16 + 8 * 40

lib = ctypes.CDLL(None)


def footprint(pid):
    room = ctypes.create_string_buffer(SIZE)
    if lib.proc_pid_rusage(ctypes.c_int(pid), ctypes.c_int(FLAVOR), ctypes.byref(room)) != 0:
        return None
    return int.from_bytes(room.raw[16 + 8 * FOOTPRINT:24 + 8 * FOOTPRINT], "little")


def main():
    pause = int(sys.argv[1]) / 1000
    pids = [int(word) for word in sys.argv[2:]]
    while True:
        line = {str(pid): size for pid, size in ((pid, footprint(pid)) for pid in pids) if size is not None}
        if not line:
            return
        print(json.dumps({"at": round(time.time() * 1000), **line}), flush=True)
        if select.select([sys.stdin], [], [], pause)[0] and not sys.stdin.read(1):
            return


main()
