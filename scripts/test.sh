#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT_DIR"

python3 -m venv "$ROOT_DIR/.venv"
"$ROOT_DIR/.venv/bin/pip" install -e "$ROOT_DIR/services/api[dev]" >/dev/null
npm install --prefix "$ROOT_DIR" >/dev/null

PYTHONPATH="$ROOT_DIR/services/api" "$ROOT_DIR/.venv/bin/pytest" "$ROOT_DIR/services/api/tests"
npm run build --workspace @clearlane/web --prefix "$ROOT_DIR"
