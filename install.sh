#!/usr/bin/env sh
# Clinic EMR installer for Linux and macOS. Requires Docker (https://docs.docker.com/get-docker/).
set -e
cd "$(dirname "$0")"
if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not installed. Install it from https://docs.docker.com/get-docker/ and run this again."
  exit 1
fi
if [ ! -f .env ]; then
  rand() { LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c "$1"; }
  sed -e "s/^DB_PASSWORD=.*/DB_PASSWORD=$(rand 32)/" \
      -e "s/^SESSION_SECRET=.*/SESSION_SECRET=$(rand 48)/" .env.example > .env
  echo "Created .env with random passwords."
fi
mkdir -p backups
docker compose up -d --build
PORT=$(grep '^APP_PORT=' .env | cut -d= -f2)
echo ""
echo "Clinic EMR is starting. Open http://localhost:${PORT:-8080} in your browser."
echo "From other devices on the clinic network use http://<this computer's IP>:${PORT:-8080}"
