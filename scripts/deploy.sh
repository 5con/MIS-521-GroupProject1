#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT_DIR"

docker compose -f "$ROOT_DIR/docker-compose.yml" up --build -d

echo "Clearlane deployed."
echo "Web: http://localhost:8080"
echo "API: http://localhost:8000"
