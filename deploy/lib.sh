# Shared helpers, sourced by the other scripts.
APP_DIR=$(cd "$(dirname "$0")/.." && pwd)
umask 077

log() { printf '==> %s\n' "$*"; }
die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

# Prints one value from an env file, without surrounding quotes.
read_env() { sed -n "s/^$2=//p" "$1" | head -n1 | tr -d '\r' | sed -e "s/^'\(.*\)'\$/\1/" -e 's/^"\(.*\)"$/\1/'; }

# Sets one value in an env file. Single quotes stop Compose from expanding $ in passwords.
write_env() {
  case $3 in *"'"*) die "$2 cannot contain a single quote." ;; esac
  KEY=$2 VALUE="'$3'" awk '
    index($0, ENVIRON["KEY"] "=") == 1 { if (!done) print ENVIRON["KEY"] "=" ENVIRON["VALUE"]; done = 1; next }
    { print }
    END { if (!done) print ENVIRON["KEY"] "=" ENVIRON["VALUE"] }' "$1" > "$1.new"
  cat "$1.new" > "$1"
  rm -f "$1.new"
}

# install.sh records where Supabase lives.
enter_supabase() {
  [ -f "$APP_DIR/deploy/supabase-dir" ] || die "Run deploy/install.sh first."
  cd "$(cat "$APP_DIR/deploy/supabase-dir")" || die "The Supabase folder is missing."
}
