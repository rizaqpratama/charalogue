#!/bin/sh
# Installs Supabase and Charalogue on a Linux server with Docker. See deploy/README.md.
set -eu
. "$(dirname "$0")/lib.sh"

SUPABASE_REF=self-hosted/v0.8.7
CONFIG="$APP_DIR/deploy/install.env"

for tool in docker git openssl curl awk; do
  command -v "$tool" >/dev/null || die "$tool is not installed."
done
docker compose version >/dev/null 2>&1 || die "The Docker Compose plugin is not installed."
docker info >/dev/null 2>&1 || die "Cannot talk to Docker. Is it running, and may this user use it?"
[ -f "$CONFIG" ] || die "Copy deploy/install.env.example to deploy/install.env and fill it in."

for key in APP_DOMAIN SUPABASE_DOMAIN SUPABASE_DIR SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS SMTP_ADMIN_EMAIL SMTP_SENDER_NAME; do
  value=$(read_env "$CONFIG" "$key")
  [ -n "$value" ] || die "Set $key in deploy/install.env."
  eval "$key=\$value"
done
case "$APP_DOMAIN $SUPABASE_DOMAIN" in
  *example.com*) die "Replace the example domains in deploy/install.env." ;;
  *://* | */*) die "Domains are plain names, without https:// or a path." ;;
esac
case $SUPABASE_DIR in /*) ;; *) die "SUPABASE_DIR must be an absolute path." ;; esac
[ "$APP_DOMAIN" != "$SUPABASE_DOMAIN" ] || die "The app and Supabase need two different domains."
[ ! -e "$SUPABASE_DIR" ] || die "$SUPABASE_DIR already exists. To update an install, run deploy/update.sh."

log "Installing Supabase $SUPABASE_REF in $SUPABASE_DIR"
mkdir -p "$(dirname "$SUPABASE_DIR")"
SETUP=$(mktemp)
trap 'rm -f "$SETUP"' EXIT
curl -fsSL "https://raw.githubusercontent.com/supabase/supabase/$SUPABASE_REF/docker/setup.sh" -o "$SETUP"
# It prints every generated secret, so its output goes to a file only this user can read.
SETUP_LOG="$APP_DIR/deploy/install.log"
if ! (umask 022; cd "$(dirname "$SUPABASE_DIR")" && sh "$SETUP" -y --skip-deps --ref "$SUPABASE_REF" --project-dir "$(basename "$SUPABASE_DIR")") > "$SETUP_LOG" 2>&1; then
  die "Supabase setup failed. See $SETUP_LOG (it may contain secrets)."
fi
rm -f "$SETUP_LOG"

ENV_FILE="$SUPABASE_DIR/.env"
chmod 600 "$ENV_FILE"
write_env "$ENV_FILE" SUPABASE_PUBLIC_URL "https://$SUPABASE_DOMAIN"
write_env "$ENV_FILE" API_EXTERNAL_URL "https://$SUPABASE_DOMAIN/auth/v1"
write_env "$ENV_FILE" PROXY_DOMAIN "$SUPABASE_DOMAIN"
write_env "$ENV_FILE" SITE_URL "https://$APP_DOMAIN"
write_env "$ENV_FILE" ADDITIONAL_REDIRECT_URLS "https://$APP_DOMAIN/**"
write_env "$ENV_FILE" OPENAI_API_KEY ""
for key in SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS SMTP_ADMIN_EMAIL SMTP_SENDER_NAME; do
  eval "write_env \"\$ENV_FILE\" $key \"\$$key\""
done
write_env "$ENV_FILE" APP_DOMAIN "$APP_DOMAIN"
write_env "$ENV_FILE" CHARALOGUE_DIR "$APP_DIR"
write_env "$ENV_FILE" GOOGLE_ENABLED false

[ -f "$APP_DIR/deploy/app.env" ] || cp "$APP_DIR/deploy/app.env.example" "$APP_DIR/deploy/app.env"
chmod 600 "$CONFIG" "$APP_DIR/deploy/app.env"
printf '%s\n' "$SUPABASE_DIR" > "$APP_DIR/deploy/supabase-dir"
cp "$APP_DIR/deploy/docker-compose.charalogue.yml" "$SUPABASE_DIR/"
(cd "$SUPABASE_DIR" && sh run.sh config add caddy charalogue >/dev/null)

sh "$APP_DIR/deploy/update.sh"

log "Done"
echo "App:       https://$APP_DOMAIN"
echo "Dashboard: https://$SUPABASE_DOMAIN (sign-in details: cd $SUPABASE_DIR && sh run.sh secrets)"
echo "deploy/install.env still holds your SMTP password. Delete it once everything works."
