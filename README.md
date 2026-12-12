# WedingCard admin

The back office of the wedding-invitation site: revenue, orders and refunds,
customers, designs, invitation links and the activity log. It's a static
**Vite + React** single-page app (no server rendering), deployed on
**Cloudflare Workers** with static assets.

It's one of three repos:

| Repo | What |
|---|---|
| [Wedding-Card](https://github.com/Bobby-choudhary4700/Wedding-Card) | The public website (Next.js) |
| [Wedding-card-backend](https://github.com/Bobby-choudhary4700/Wedding-card-backend) | The API (NestJS + PostgreSQL) |
| **WedingCard-admin** (this repo; local folder `Trackbud-admin`) | The admin app |

## How it works

```
Browser ──► Cloudflare (admin.your-site.example)
              ├─ /*        static files from dist/ (index.html for app routes)
              └─ /api/*    worker/index.ts ──► the API (API_URL), without /api
```

- The app calls `/api/v1/...` on its **own origin**. The Worker forwards those
  calls to the API, so the API's httpOnly sign-in cookies stay first-party,
  just like the website's Next.js `/api` rewrite. No CORS is involved.
- Admins are ordinary accounts with the `ADMIN` role. They sign in here with
  email and password; the API checks the session and the role on every
  request.
- The API only accepts changes from origins it knows: set `ADMIN_URL` in the
  API's environment to this app's address.

## Running it locally

Needs the API running (`pnpm start:dev` in `../Wedding-card-backend`, with
`ADMIN_URL=http://localhost:5173` in its `.env`), and the website for links
and the browser tests.

```bash
pnpm install
cp .env.example .env.local
pnpm dev            # http://localhost:5173 (proxies /api to http://localhost:4000)
```

| Task | Command |
|---|---|
| Dev server | `pnpm dev` |
| Type check / lint / format | `pnpm typecheck` / `pnpm lint` / `pnpm format` |
| Build (static files in `dist/`) | `pnpm build` |
| Run the real Worker locally (http://localhost:8787) | `cp .dev.vars.example .dev.vars`, then `pnpm preview` |
| Browser tests (Playwright) | `pnpm test:e2e` |
| Regenerate the Worker's types after editing `wrangler.jsonc` | `pnpm cf-typegen` |

Locally, cookies are shared by every port of `localhost`, so signing in to
the admin app also signs you in to the website (and signing out signs you
out of both). In production they're different hosts with separate sessions.

## Deploying to Cloudflare

1. **Variables.** Build-time (public, inlined into the JavaScript):
   `VITE_SITE_URL` (the website), `VITE_SITE_NAME`, `VITE_INVITE_HOST`
   (empty = the website's host without `www.`). Runtime (the Worker):
   `API_URL`, the API's public origin, e.g. `https://wedding-card-api.onrender.com`.
2. **Deploy**, either:
   - **From your machine:** `pnpm exec wrangler login`, put the `VITE_*`
     values in `.env.production.local`, set `API_URL` in `wrangler.jsonc`
     (or in the dashboard), then `pnpm deploy`.
   - **From GitHub (Workers Builds):** Cloudflare dashboard → Workers &
     Pages → Create → Import a repository → this repo. Build command
     `pnpm build`, deploy command `pnpm exec wrangler deploy`. Add the
     `VITE_*` values as build variables and `API_URL` as a runtime variable.
3. **Domain.** Add a custom domain to the Worker, e.g. `admin.your-site.example`
   (Settings → Domains & Routes). A subdomain of the website keeps everything
   under one domain; `admin` is a reserved invitation name, so it can't
   clash with an invitation link.
4. **The API.** Set `ADMIN_URL=https://admin.your-site.example` in the API's
   environment and redeploy it. Without it, every change made in the admin
   app is refused (`FORBIDDEN_ORIGIN`).
5. **The website.** Set `NEXT_PUBLIC_ADMIN_URL` to the same address, so
   admins get an "Admin" link in the header and old `/admin/...` links
   redirect here. Set `CATALOG_REVALIDATE_SECRET` to the same long random
   value in the website and the API, so the catalog updates as soon as an
   admin saves a design.
6. **Check the client IP.** The Worker sends the visitor's IP to the API in
   `X-Forwarded-For` (from Cloudflare's `CF-Connecting-IP`). Sign in once
   and check the API's log shows your real IP, as for the website (backend
   README → "Check the client IP").

Cloudflare Pages works too (`dist/` as the output, plus a Pages Function
for `/api/*`), but Workers with static assets is what Cloudflare recommends
for new projects, and it's what `wrangler.jsonc` sets up.

## Security notes

- `public/_headers` adds `X-Frame-Options: DENY`, `nosniff`,
  `Referrer-Policy: no-referrer` and `noindex` to every page.
- There's deliberately no Content-Security-Policy: design previews are
  `srcdoc` iframes, which inherit the page's CSP and would block the designs'
  own scripts and fonts. The previews are sandboxed instead (no
  `allow-same-origin`, see `src/lib/page-sandbox.ts`).
- Never put a secret in a `VITE_` variable: it ends up in the JavaScript
  that anyone can download.
