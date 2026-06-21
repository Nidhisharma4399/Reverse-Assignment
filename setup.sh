#!/usr/bin/env bash
# ==============================================================================
# REVERSE - Collection Booking & Operations Dashboard
# Fully automated setup script.
#
# This script:
#   1. Checks for docker / docker compose
#   2. Auto-detects free host ports (so it never clashes with other running
#      containers on this machine) and writes them into .env
#   3. Builds and starts the full stack (db + backend + frontend)
#   4. Waits for health checks and prints the URLs to use
#
# Usage:
#   ./setup.sh            # build + start
#   ./setup.sh down        # stop and remove containers
#   ./setup.sh logs        # tail logs
#   ./setup.sh reset        # stop, wipe db volume, rebuild fresh
# ==============================================================================

set -euo pipefail

cd "$(dirname "$0")"

ENV_FILE=".env"
COMPOSE_CMD=""

# ---------------------------------------------------------------------------
# 0. Resolve docker compose command (v2 plugin vs standalone binary)
# ---------------------------------------------------------------------------
if docker compose version >/dev/null 2>&1; then
  COMPOSE_CMD="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE_CMD="docker-compose"
else
  echo "ERROR: docker compose is not installed. Please install Docker Desktop / docker-compose-plugin." >&2
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "ERROR: docker is not installed or not in PATH." >&2
  exit 1
fi

# ---------------------------------------------------------------------------
# 1. Helper: find a free TCP port on the host, starting from a given port
# ---------------------------------------------------------------------------
is_port_free() {
  local port="$1"
  # Port is free if nothing is listening AND no docker container is publishing it
  if command -v ss >/dev/null 2>&1; then
    if ss -ltn 2>/dev/null | awk '{print $4}' | grep -qE "[:.]${port}$"; then
      return 1
    fi
  fi
  if docker ps --format '{{.Ports}}' 2>/dev/null | grep -qE "0\.0\.0\.0:${port}->|:::${port}->"; then
    return 1
  fi
  return 0
}

find_free_port() {
  local start_port="$1"
  local port="$start_port"
  for _ in $(seq 1 200); do
    if is_port_free "$port"; then
      echo "$port"
      return 0
    fi
    port=$((port + 1))
  done
  echo "ERROR: could not find a free port starting at ${start_port}" >&2
  exit 1
}

# ---------------------------------------------------------------------------
# 2. Auto-pick free ports and (re)write .env
#    Starts searching from high, low-collision ranges (4600+) since this
#    machine already heavily uses 3xxx/5xxx/7xxx/8xxx/9xxx/11xxx.
# ---------------------------------------------------------------------------
echo "==> Scanning for free ports..."
FRONTEND_PORT=$(find_free_port 4600)
BACKEND_PORT=$(find_free_port $((FRONTEND_PORT + 1)))
DB_PORT=$(find_free_port $((BACKEND_PORT + 1)))

echo "    Frontend -> ${FRONTEND_PORT}"
echo "    Backend  -> ${BACKEND_PORT}"
echo "    Postgres -> ${DB_PORT}"

cat > "$ENV_FILE" <<EOF
FRONTEND_PORT=${FRONTEND_PORT}
BACKEND_PORT=${BACKEND_PORT}
DB_PORT=${DB_PORT}

POSTGRES_USER=reverse_user
POSTGRES_PASSWORD=reverse_pass
POSTGRES_DB=reverse_db

VITE_API_BASE_URL=http://localhost:${BACKEND_PORT}
EOF

echo "==> Wrote ${ENV_FILE} with auto-detected free ports."

# ---------------------------------------------------------------------------
# 3. Command dispatch
# ---------------------------------------------------------------------------
ACTION="${1:-up}"

case "$ACTION" in
  down)
    echo "==> Stopping and removing containers..."
    $COMPOSE_CMD down
    exit 0
    ;;
  logs)
    $COMPOSE_CMD logs -f
    exit 0
    ;;
  reset)
    echo "==> Stopping containers and wiping database volume..."
    $COMPOSE_CMD down -v
    ;;
esac

# ---------------------------------------------------------------------------
# 4. Build and start the stack
# ---------------------------------------------------------------------------
echo "==> Building images (this can take a few minutes the first time)..."
$COMPOSE_CMD build

echo "==> Starting containers..."
$COMPOSE_CMD up -d

echo "==> Waiting for backend health check..."
for i in $(seq 1 60); do
  if curl -sf "http://localhost:${BACKEND_PORT}/health" >/dev/null 2>&1; then
    echo "    Backend is healthy."
    break
  fi
  sleep 2
  if [ "$i" -eq 60 ]; then
    echo "WARNING: backend did not report healthy in time. Check logs with './setup.sh logs'." >&2
  fi
done

cat <<EOF

==============================================================
 REVERSE Collection Booking & Operations Dashboard is running
==============================================================

 Frontend (Booking Form + Dashboard): http://localhost:${FRONTEND_PORT}
 Backend API:                          http://localhost:${BACKEND_PORT}
 API Docs (Swagger):                   http://localhost:${BACKEND_PORT}/docs
 Postgres (host port):                 ${DB_PORT}

 Useful commands:
   ./setup.sh logs    # tail logs
   ./setup.sh down    # stop everything
   ./setup.sh reset   # stop, wipe DB, rebuild fresh

==============================================================
EOF
