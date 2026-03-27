#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VENV_DIR="$ROOT_DIR/.venv"

cd "$ROOT_DIR"

if [ ! -d "$VENV_DIR" ]; then
  python3 -m venv "$VENV_DIR"
fi

"$VENV_DIR/bin/pip" install -e "$ROOT_DIR/services/api[dev]" >/dev/null

if [ ! -d "$ROOT_DIR/node_modules" ]; then
  npm install --prefix "$ROOT_DIR" >/dev/null
fi

export PYTHONPATH="$ROOT_DIR/services/api"

cleanup() {
  if [ -n "${API_PID:-}" ]; then kill "$API_PID" >/dev/null 2>&1 || true; fi
  if [ -n "${WEB_PID:-}" ]; then kill "$WEB_PID" >/dev/null 2>&1 || true; fi
}

trap cleanup EXIT INT TERM

echo "Starting Clearlane API on http://localhost:8000"
"$VENV_DIR/bin/uvicorn" app.main:app --host 0.0.0.0 --port 8000 --reload --app-dir "$ROOT_DIR/services/api" &
API_PID=$!

echo "Starting Clearlane web app on http://localhost:5173"
npm run dev --workspace @clearlane/web --prefix "$ROOT_DIR" -- --host 0.0.0.0 --port 5173 &
WEB_PID=$!

wait "$API_PID" "$WEB_PID"
