#!/bin/sh
# Builds the face pack. Arguments go to build.py: see README.md.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
project="$(cd "$here/../../../../.." && pwd)"
python="${FACES_PYTHON:-$project/tools-venv/bin/python}"
if [ ! -x "$python" ]; then
  echo "No Python at $python. Make one: python3 -m venv '$project/tools-venv' && '$project/tools-venv/bin/pip' install -r '$here/requirements.txt'" >&2
  exit 1
fi
exec "$python" -I -B "$here/build.py" "$@"
