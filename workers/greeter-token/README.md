# carlosalves-greeter-token — greeter token service

A small Cloudflare Worker that lets the static carlosalves.uk site offer
live conversations with Mira (the Nuance Live / Nuplex Beta greeter)
without the Nuance API key ever reaching a browser.

- **Live at:** https://carlosalves-greeter-token.carlos-alves-one.workers.dev
- **Source of truth for the pages:** `public/greeter-config.json`
  (`mintBaseUrl` points here; setting `enabled` to false there is the
  kill switch for the live greeter on every page).

## Endpoints

| Endpoint | What it does |
| --- | --- |
| `GET /availability` | Asks Nuance for the account's credits and active sessions (cached ~60s) and answers `{ "available": true }` only when a conversation can actually start. |
| `POST /session-tokens` | Mints one short-lived Nuance session token (`st_...`) with the approved Mira script applied server-side, and returns `{ "token": ..., "expires_at": ... }`. |

Status codes the pages understand: `429` = the day's beta credits are
spent, `503` = busy / unreachable / not configured, `401`/`403` = the
key was refused. Anything else shows the written greeter, which is
always on the page.

## Protection

- Only requests from `https://carlosalves.uk` and
  `https://www.carlosalves.uk` origins are served; everything else
  gets `403`. CORS is locked to the same two origins.
- Minting is rate-limited per IP (10 per minute, `RATE_LIMITER`
  binding) and gated on the account still having credits and a free
  conversation slot (the beta allows 10 credits a day, 1 conversation
  at a time).
- The approved system prompt lives only in `worker.js`, server-side.

## The secret (important)

The Worker reads the Nuance key from a Worker **secret** named
`NUANCE_API_KEY`. It is set in the Cloudflare dashboard (Workers &
Pages -> `carlosalves-greeter-token` -> Settings -> Variables and
Secrets) and is never stored in this repo. Until it is set, the Worker
answers `available: false` and `503` cleanly, so the site simply shows
the busy message and the written greeter.

If this script is ever re-uploaded through the Cloudflare API, check
afterwards that the `NUANCE_API_KEY` secret is still listed on the
Worker; if a bindings-replacing upload removed it, paste it again in
the dashboard.

## Files

- `worker.js` — the Worker (single module, no dependencies).
- `wrangler.toml` — name, entrypoint and the rate-limit binding, for
  anyone deploying with Wrangler. The Worker was originally deployed
  through the Cloudflare API with exactly these settings.
