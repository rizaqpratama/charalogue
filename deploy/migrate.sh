#!/bin/sh
# Applies new files from supabase/migrations, each in its own transaction. History is kept in the
# same table the Supabase CLI uses, so either tool can continue from the other.
set -eu
. "$(dirname "$0")/lib.sh"
enter_supabase

psql_db() { docker compose exec -T db psql -U postgres -d postgres -v ON_ERROR_STOP=1 -qAt "$@"; }

psql_db <<'SQL'
set client_min_messages = warning;
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
SQL
applied=$(psql_db -c 'select version from supabase_migrations.schema_migrations')

for file in "$APP_DIR"/supabase/migrations/*.sql; do
  base=$(basename "$file" .sql)
  version=${base%%_*}
  if printf '%s\n' "$applied" | grep -qxF "$version"; then continue; fi
  log "Applying $base"
  { cat "$file"; printf "\ninsert into supabase_migrations.schema_migrations (version, name) values ('%s', '%s');\n" "$version" "${base#*_}"; } |
    psql_db --single-transaction -f - || die "$base failed and was rolled back."
done
# Tell the API about new tables and functions.
psql_db -c "notify pgrst, 'reload schema'"
