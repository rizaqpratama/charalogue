#!/bin/sh
# Builds this version of the app, applies new migrations and restarts what changed.
set -eu
. "$(dirname "$0")/lib.sh"
enter_supabase

cp "$APP_DIR/deploy/docker-compose.charalogue.yml" .
log "Building Charalogue"
docker compose build charalogue

log "Starting the database"
docker compose up -d --wait db auth storage
sh "$APP_DIR/deploy/migrate.sh"

log "Starting everything"
sh run.sh start
# Caddy reads its file only at startup, and Compose doesn't notice when a mounted file changes.
docker compose restart caddy
docker image prune -f --filter label=com.docker.compose.service=charalogue >/dev/null
