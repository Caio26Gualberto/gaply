#!/bin/bash
set -euo pipefail

TAG="$1"
GHCR_USER="$2"
read -r GHCR_TOKEN

cd /opt/gaply
echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin
export API_TAG="$TAG"

docker compose pull
docker compose up -d --wait postgres

set -a
. ./.env
set +a
ConnectionStrings__DefaultConnection="Host=127.0.0.1;Port=5432;Database=gaply;Username=postgres;Password=$POSTGRES_PASSWORD" ./efbundle

docker compose up -d --remove-orphans
docker logout ghcr.io
docker image prune -f
