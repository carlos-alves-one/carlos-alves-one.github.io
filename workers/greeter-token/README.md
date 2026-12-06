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
| `POST /transcripts` | Receives a finished conversation's transcript from the page and emails it to Carlos (see below), keeping a private backup copy in KV. Answers `202 { "accepted": true }` once the payload validates; delivery happens in the background. |

## Transcript email and backup

The page collects the finished lines of each conversation (Mira's and
the visitor's) and posts them here when the conversation ends — the
panel note on the site tells the visitor a transcript is sent to
Carlos Alves Consulting, and tapping Start is the agreement.

- **Email**: sent via the `send_email` binding (`EMAIL`), which is
  pinned with `destination_address = "carlos.alves.one@gmail.com"` —
  this Worker cannot email anyone else. The from address is
  `mira@carlosalves.uk`. Subject: "Mira conversation transcript —
  <page>, <date time Europe/London>"; the body is the conversation in
  order, each line with a `[+m:ss]` offset and a Mira / Visitor label.
- **Backup**: the same payload is written to the `TRANSCRIPTS_KV`
  namespace (title `greeter-transcripts`), one key per conversation
  (`transcript:<date>:<conversation-id>`), with a ~90-day TTL. The
  backup is private to this Cloudflare account.
- Payloads are validated (shape, at most 500 lines, 64 KB total) and
  the endpoint is rate-limited per IP like minting. Logs record only
  the conversation id, line count and failure codes — never the
  transcript text.

### Setup Carlos still has to do in the Cloudflare dashboard

Email sending does not work until these are done (the endpoint accepts
transcripts and the KV backup works regardless; sends simply fail
until then, and the failure is logged without the transcript):

1. **Onboard carlosalves.uk for email sending**: dashboard →
   carlosalves.uk → Email Service (Email Routing / Email Sending) →
   Onboard Domain, and accept the DNS records Cloudflare adds
   (SPF/DKIM/DMARC and the `cf-bounce` subdomain). This does not affect
   the website or the existing redirect/booking rules.
2. **Verify the destination address**: Email Routing → Destination
   Addresses → add `carlos.alves.one@gmail.com`, then click the
   verification link in the email Cloudflare sends to that Gmail.
   Until that click, every send fails with "destination address is not
   a verified address".
3. On the first live tests, check Gmail's **Spam** folder as well as
   the inbox; if transcripts land there, add a Gmail filter for
   `mira@carlosalves.uk` → "Never send it to Spam".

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
