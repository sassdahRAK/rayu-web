#!/usr/bin/env bash
#
# design-md.sh - Convenient wrapper for design-md.py
#

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PYTHON_BIN="$(which python3 || echo "python")"

if ! command -v "$PYTHON_BIN" >/dev/null 2>&1; then
  echo "Error: python3 is required to run this helper." >&2
  exit 1
fi

exec "$PYTHON_BIN" "$SCRIPT_DIR/design-md.py" "$@"
