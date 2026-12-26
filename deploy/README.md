# Host it yourself

Runs Charalogue and its own copy of Supabase on one Linux server. It adds the app to Supabase's official Docker setup and leaves their files alone, so their updates keep working.

## What you need

- A Linux server with Docker and the Compose plugin. Plan for at least 4 GB of memory, because building the app needs about 2 GB by itself, and enough disk for your images.
- Two DNS names pointing at the server, one for the app and one for Supabase. Browsers load images straight from Supabase, so both must be public.
- Ports 80 and 443 open and unused. Certificates are issued and renewed automatically.
- An SMTP account for sending email. The mail server must support encryption (TLS), which all the usual providers do.

## Install

```bash
git clone https://github.com/rizaqpratama/charalogue.git /opt/charalogue
cd /opt/charalogue
cp deploy/install.env.example deploy/install.env   # domains and SMTP
cp deploy/app.env.example deploy/app.env           # optional AI keys
nano deploy/install.env deploy/app.env
sh deploy/install.sh
```

The script generates every secret, applies the database migrations, builds the app and starts it. Then create your account at `https://<your app domain>/signup`.

If the app is only for you, close sign-ups next: set `DISABLE_SIGNUP=true` in the Supabase folder's `.env`, then run `sh deploy/update.sh`. Leaving them open lets anyone create an account and, if you added AI keys, spend your credit.

## Settings

| File | Contains |
| --- | --- |
| `/opt/supabase/.env` | Domains, email, sign-ups, Google sign-in, and every secret |
| `deploy/app.env` | AI keys and the daily limit |

Run `sh deploy/update.sh` after changing either one.

For Google sign-in, set `GOOGLE_ENABLED=true`, `GOOGLE_CLIENT_ID` and `GOOGLE_SECRET` in the Supabase `.env`. The callback URL to give Google is `https://<supabase domain>/auth/v1/callback`.

## Update

```bash
sh deploy/backup.sh
git pull
sh deploy/update.sh
```

The app is unavailable for a few seconds at the end, or for up to five minutes if images are still being generated.

Supabase is updated separately. Make a backup, then follow [their guide](https://supabase.com/docs/guides/self-hosting/updating) in `/opt/supabase`, and run `sh deploy/update.sh` afterwards.

## Back up and restore

`sh deploy/backup.sh` saves the database, images and secrets without downtime. For a nightly copy, add this with `crontab -e`:

```
0 3 * * * cd /opt/charalogue && sh deploy/backup.sh >> backups/backup.log 2>&1
```

**Copy the backups to another machine.** One on the same disk won't survive losing the server. They hold every secret, so keep them private. Old ones are never deleted for you.

To restore, on this server or on a new one after running `install.sh`:

```bash
sh deploy/restore.sh backups/<date>
```

It replaces all current data, asks first, and moves the old data aside. It also restores the old domains, so on a server with new ones, edit the Supabase `.env` and run `sh deploy/update.sh`.

## Moving from hosted Supabase

The scripts don't copy existing data. Use Supabase's guides to move [the database](https://supabase.com/docs/guides/self-hosting/restore-from-platform) and then [the files](https://supabase.com/docs/guides/self-hosting/copy-from-platform-s3), for the `character-assets` bucket. Restore into a fresh install, before anyone uses it. This path has not been tested with Charalogue, so keep the hosted project until you have checked the result.

The database guide connects through port 5432, which is closed here. In `/opt/supabase`, run its `psql` commands as `docker compose exec -T db psql -U postgres -d postgres`, and pass each file through standard input.

## Useful commands

Run these in `/opt/supabase`:

```bash
sh run.sh status             # what is running
sh run.sh logs charalogue    # app logs
sh run.sh secrets            # dashboard password and API keys
```

## Good to know

- Realtime, Edge Functions and the connection pooler are switched off, because the app doesn't use them. The database has no port open to the internet.
- The Supabase dashboard is at your Supabase domain, behind a password.
- There is no limit on sign-in attempts per visitor, so use a strong password.
- Docker bypasses firewalls such as `ufw` for ports it publishes. Only 80 and 443 are published here.
