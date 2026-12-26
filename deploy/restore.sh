#!/bin/sh
# Replaces ALL current data with a backup made by backup.sh.
# Usage: sh deploy/restore.sh <backup folder>
set -eu
. "$(dirname "$0")/lib.sh"
[ $# -ge 1 ] && [ -d "$1" ] || die "Usage: sh deploy/restore.sh <backup folder>"
backup=$(cd "$1" && pwd)
for file in database.tar.gz db-config.tar.gz images.tar.gz supabase.env app.env; do
  [ -s "$backup/$file" ] || die "$backup/$file is missing."
done
docker image inspect charalogue:latest >/dev/null 2>&1 || die "Run deploy/install.sh first."
enter_supabase
here=$(pwd)

if [ "${2:-}" != "--yes" ]; then
  printf 'This replaces the database, images and secrets in %s. Type "restore" to continue: ' "$here"
  read -r answer
  [ "$answer" = restore ] || die "Nothing was changed."
fi

log "Stopping"
docker compose down --remove-orphans

# Secrets must match the restored database, but this server keeps its own paths.
cp "$backup/supabase.env" .env
write_env .env CHARALOGUE_DIR "$APP_DIR"
cp "$backup/app.env" "$APP_DIR/deploy/app.env"

# Files belong to container users, so they are swapped from inside a container. The previous data
# is moved aside, not deleted.
log "Unpacking"
stamp=$(date +%Y-%m-%d-%H%M%S)
docker run --rm --network none --user root --entrypoint sh -v "$here/volumes:/volumes" -v "$backup:/backup:ro" charalogue:latest -euc "
  for dir in db/data storage; do
    mv /volumes/\$dir /volumes/\$dir.before-$stamp
    mkdir /volumes/\$dir
    chown --reference=/volumes/\$dir.before-$stamp /volumes/\$dir
    chmod --reference=/volumes/\$dir.before-$stamp /volumes/\$dir
  done
  tar -C /volumes/db/data --numeric-owner -xzpf /backup/database.tar.gz
  tar -C /volumes/storage --numeric-owner --xattrs --xattrs-include='*' -xzpf /backup/images.tar.gz
"
docker compose run --rm -T --no-deps --user root --entrypoint tar -v "$backup:/backup:ro" db \
  -C /etc/postgresql-custom -xzpf /backup/db-config.tar.gz
sh "$APP_DIR/deploy/update.sh"
log "Restored. The previous data is in $here/volumes, in the folders ending in .before-$stamp."
