#!/usr/bin/env sh
# Updates Clinic EMR to the version in this folder. Your data is kept.
set -e
cd "$(dirname "$0")"
docker compose up -d --build
echo "Updated. Database changes are applied automatically when the app starts."
