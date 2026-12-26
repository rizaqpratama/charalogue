#!/bin/sh
# Saves the database, images and secrets to one folder, without downtime.
# Usage: sh deploy/backup.sh [folder]   (default: backups/ in the app folder)
set -eu
. "$(dirname "$0")/lib.sh"
target=${1:-$APP_DIR/backups}
mkdir -p "$target"
target=$(cd "$target" && pwd)/$(date +%Y-%m-%d-%H%M%S)
enter_supabase
mkdir "$target.partial"

log "Database"
# A physical copy: it keeps accounts, permissions and extensions exactly as they are.
# Supabase's image allows this user in over the local socket, but not yet for copying.
docker compose exec -T db sh -euc '
  hba=/etc/postgresql/pg_hba.conf
  rule="local replication supabase_admin trust"
  grep -qxF "$rule" $hba || { echo "$rule" >> $hba; psql -U supabase_admin -d postgres -qAtc "select pg_reload_conf()" >/dev/null; sleep 1; }
'
docker compose exec -T db pg_basebackup -h /var/run/postgresql -U supabase_admin -D - -Ft -X fetch -c fast -z > "$target.partial/database.tar.gz"
docker compose exec -T db tar -C /etc/postgresql-custom -czf - . > "$target.partial/db-config.tar.gz"
log "Images"
# After the database, so every image it lists is included unless it was deleted meanwhile.
# Supabase keeps each image's type in extended attributes. Its own images have a tar that drops
# them, so this uses the one in the app's image. Exit code 1 only means a file changed meanwhile.
docker run --rm --network none --user root --entrypoint tar -v "$PWD/volumes/storage:/storage:ro" charalogue:latest \
  --xattrs --xattrs-include='*' --numeric-owner -C /storage -czf - . > "$target.partial/images.tar.gz" || [ $? -eq 1 ] || die "Copying the images failed."
log "Settings"
cp .env "$target.partial/supabase.env"
cp "$APP_DIR/deploy/app.env" "$target.partial/app.env"

for archive in "$target.partial"/*.tar.gz; do gzip -t "$archive" || die "$archive is damaged."; done
# The final name appears only once the backup is complete.
mv "$target.partial" "$target"
log "Saved $target"
