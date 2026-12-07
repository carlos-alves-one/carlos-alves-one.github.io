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
| `POST /session-tokens` | Verifies the request's Cloudflare Turnstile token server-side (see "Human check" below), then mints one short-lived Nuance session token (`st_...`) with the approved Mira script applied server-side, and returns `{ "token": ..., "expires_at": ... }`. |
| `POST /transcripts` | Receives a finished conversation's transcript from the page and emails it to Carlos (see below), keeping a private backup copy in KV. Answers `202 { "accepted": true }` once the payload validates; delivery happens in the background. |

## Human check, name and optional email (Turnstile gate)

Before Start, the panel runs three steps: a Cloudflare Turnstile
check, the visitor's first name, and an optional follow-up email. The
mint request body is `{ sector, turnstileToken, visitorName,
visitorEmail? }`, and this Worker is the enforcement point:

- **Turnstile**: the token is verified against
  `challenges.cloudflare.com/turnstile/v0/siteverify` with the
  `TURNSTILE_SECRET` secret binding (the widget is "Mira greeter -
  carlosalves.uk", managed mode, domains carlosalves.uk +
  www.carlosalves.uk). Missing/failed verification → `403
  { "error": "verification_failed" }`, which the page presents as its
  plain busy message. Verification fails closed: no secret binding
  means no mints. The widget's **public sitekey** lives in exactly one
  place — `turnstileSiteKey` in `public/greeter-config.json`; the
  secret lives only in the Worker binding, never in the repo.
- **Name**: sanitised here (name-like text only, collapsed, 40-char
  cap) and appended to that session's prompt as one line ("The
  visitor's name is … Use it naturally now and then …"). The stored
  approved script is never altered, and the name line is per-mint
  only.
- **Email**: genuinely optional. If a non-empty value is not shaped
  like an address, the mint is refused with `400
  { "error": "invalid_email" }` — checked *before* the Turnstile
  verification, so the visitor's single-use check token is not spent
  and they can correct or clear the address and retry. A valid email
  is never put in the prompt; it is stored on the transcript record
  (email + KV backup) next to the visitor's name.

**Deploy order matters**: this enforcing Worker must be deployed
*before* (or together with) the site change that makes the panel send
Turnstile tokens — and the panel change must not go live before the
Worker, or every mint is refused and Mira shows as busy (the written
greeter is unaffected either way). The `TURNSTILE_SECRET` binding is
already set on the live Worker; it is inert until this code deploys.

## Transcript email and backup

The page collects the finished lines of each conversation (Mira's and
the visitor's) and posts them here when the conversation ends — the
panel note on the site tells the visitor a transcript is sent to
Carlos Alves Consulting, and tapping Start is the agreement. The
payload also carries the visitor's first name and optional email from
the pre-start fields (sanitised again here); both are stored on the
record, so the transcript email shows "Visitor name:" / "Visitor
email:" lines and the KV backup holds the same fields.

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
- Minting requires a passed Cloudflare Turnstile check, verified
  server-side (see "Human check" above), is rate-limited per IP
  (10 per minute, `RATE_LIMITER` binding) and gated on the account
  still having credits and a free conversation slot (the beta allows
  10 credits a day, 1 conversation at a time).
- The approved system prompt lives only in `worker.js`, server-side.

## The secret (important)

The Worker reads the Nuance key from a Worker **secret** named
`NUANCE_API_KEY`, and the Turnstile secret from a second secret named
`TURNSTILE_SECRET`. Both are set in the Cloudflare dashboard (Workers
& Pages -> `carlosalves-greeter-token` -> Settings -> Variables and
Secrets) and are never stored in this repo. Until the Nuance key is
set, the Worker answers `available: false` and `503` cleanly, so the
site simply shows the busy message and the written greeter.

If this script is ever re-uploaded through the Cloudflare API, check
afterwards that both secrets are still listed on the Worker; if a
bindings-replacing upload removed one, paste it again in the
dashboard.

## Files

- `worker.js` — the Worker (single module, no dependencies).
- `wrangler.toml` — name, entrypoint and the rate-limit binding, for
  anyone deploying with Wrangler. The Worker was originally deployed
  through the Cloudflare API with exactly these settings.
