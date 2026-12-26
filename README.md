# Charalogue

*Every character has an identity. Keep it consistent.*

A private studio for managing original characters: profiles, character sheets, versioned identity locks, an image library, wardrobe, prompts and universes.

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui · Supabase (Postgres, Auth, Storage)

## Run it locally

You need Node 22+ and Docker (for the local Supabase stack).

```bash
npm install
npm run db:start              # starts Supabase and applies supabase/migrations
cp .env.example .env.local
npx supabase status -o env    # copy PUBLISHABLE_KEY into .env.local
npm run dev                   # http://localhost:3000
```

Sign-up needs no email confirmation locally. Emails the app sends are caught by Mailpit at http://127.0.0.1:54324.

**Sample data (optional).** Set `SEED_EMAIL` and `SEED_PASSWORD` in `.env.local`, then run `npm run seed`. It adds three characters, a universe, images, outfits and prompts to that account. The app itself contains no sample data.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Publishable key. Safe in the browser, because row level security decides access |
| `NEXT_PUBLIC_SITE_URL` | in production | Public origin, used in email and OAuth redirects |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | no | `true` shows "Continue with Google" |
| `GEMINI_API_KEY`, `OPENAI_API_KEY` | no | Turn on the Generation Studio. Set either or both. Server only |
| `GENERATION_DAILY_LIMIT` | no | Images each user may request in any 24 hours. Default 20, and 0 turns generation off |
| `GEMINI_IMAGE_MODEL`, `OPENAI_IMAGE_MODEL` | no | Override the default models, `gemini-nano-banana-2.1` and `gpt-image-2.6-sunburst` |
| `GEMINI_BASE_URL`, `OPENAI_BASE_URL` | no | Send requests through a proxy, or to a mock in tests |
| `SEED_EMAIL`, `SEED_PASSWORD` | no | Only read by `npm run seed` |

The app never uses a Supabase secret or service-role key. `NEXT_PUBLIC_` values are inlined at build time, so rebuild after changing them. The others only need a restart.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Develop, build, serve the build |
| `npm run lint` / `typecheck` | ESLint, TypeScript |
| `npm test` | Unit tests: prompt resolution, image checks, schemas |
| `npm run test:db` | Access and identity rules, against the running local Supabase |
| `npm run test:e2e` | Playwright against a production build. Run `npm run build` first, and `npx playwright install chromium` once. AI providers are mocked, so it costs nothing. If port 3000 is busy, set `E2E_PORT` |
| `npm run db:reset` | **Deletes all local data** and re-applies migrations |
| `npm run db:types` | Regenerates database types. Add `-- --local` or `-- --linked` |

The database and end-to-end tests create throwaway accounts. Point them at a local stack, never at production.

## How it is organized

```
src/app            Routes. Pages read data and compose components
src/components     UI by feature, with shadcn primitives in ui/
src/hooks          Client state: actions, filters, image queries
src/lib            Pure logic and shared schemas, no database access
src/server
  repositories     All reads
  actions          All writes, as server actions
  generation       AI provider adapters and the job runner
supabase/migrations  Schema, identity rules, access rules
deploy             Scripts for hosting it all yourself
```

- **Writes** go through `runAction`, which checks the session, validates with the same Zod schema as the form, and turns errors into readable messages.
- **Uploads** go from the browser straight to a private bucket through short-lived signed URLs, at a path the server picks. The server then checks the file's actual bytes before it creates a database row.
- **Images** are served only through signed URLs. Grids load 720px thumbnails and the viewer loads originals.

### Identity rules

These are enforced in Postgres, not only in the UI:

- Images start as unreviewed. Only an explicit promotion makes one canonical, whether it was uploaded or generated.
- Locking snapshots the references, appearance and base prompt as a numbered version. A version can't be changed afterwards, except for its notes.
- A locked character's appearance and references can't be edited. Starting a revision unlocks it, and locking again creates the next version.
- Images that belong to a version can't be deleted unless the whole character is deleted.

### Generation

- The studio sends the prompt and the chosen references to Google or OpenAI. A locked character starts with its locked references, any other with its canonical images.
- A request creates a job and returns at once. The work continues on the server, so closing the tab doesn't lose it.
- Results are saved to the character's gallery as unreviewed, with their prompt, model and references.
- Every requested image counts toward the daily limit, even if it fails. The count lives in a table users can read but not change.
- To add a provider, write an adapter like `src/server/generation/openai.ts`, then add it to `config.ts`, `ProviderId` and `generationSchema`.

### Access

Every user-owned table has row level security. Foreign keys include the owner, so a row can't point at another user's data. Storage paths start with the user's id, and policies check it.

## Deploy

To run everything on your own server instead of Supabase Cloud and Vercel, see [deploy/README.md](deploy/README.md).

**1. Supabase**

```bash
npx supabase login
npx supabase link --project-ref <ref>
npx supabase db push
```

This creates the tables, policies and private bucket. Then, in the dashboard under Authentication:

- Set the **Site URL** to your domain and add `https://<domain>/**` to the redirect URLs.
- Keep email confirmation on, and configure custom SMTP. The built-in sender is heavily rate limited.
- Set the minimum password length to 8, to match the app.
- Confirmation and reset links work in the browser that requested them. To make them work on any device, point the email templates at `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email` (for reset: `type=recovery&next=/reset-password`).

**2. Vercel**

Import the repository, set the environment variables above and deploy. Any host that runs `next build` and `next start` works too.

**3. Image generation (optional)**

Set an API key, and **set a spending limit in the provider's own dashboard**. The daily limit is per account, so anyone who can sign up gets their own allowance. If the app is only for you, turn off new sign-ups in Supabase under Authentication. Generation needs up to 300 seconds of function time, so check that your host allows it.

**4. Google sign-in (optional)**

Create an OAuth client in Google Cloud with the callback URL shown in Supabase under Authentication → Providers → Google. Enable the provider there, set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` and redeploy.

## Known limits

- Generation jobs run inside the web server. If it restarts midway, the job is reported as failed after six minutes, and the provider may still charge for it.
- Consistency checks are visual, side by side. There is no automatic similarity score.
- An upload abandoned halfway (a closed tab, for example) can leave a file in storage with no database row. It stays private but uses space.
- Uploads accept JPEG, PNG, WebP and AVIF up to 25 MB.
