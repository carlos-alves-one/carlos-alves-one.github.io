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
| `POST /verify-email` | Sends a 6-digit verification code to the visitor's email address (see "Email verification gate" below). Answers `{ "sent": true, "expiresInSeconds": 600 }`. |
| `POST /verify-email/check` | Checks a typed code; on a match it issues the single-use grant the mint requires and answers `{ "grant": ..., "visitorEmail": ... }`. |
| `POST /session-tokens` | Requires a valid verification grant (see below), then mints one short-lived Nuance session token (`st_...`) with the approved Mira script applied server-side, and returns `{ "token": ..., "expires_at": ... }`. |
| `POST /transcripts` | Receives a finished conversation's transcript from the page and emails it to Carlos (see below), keeping a private backup copy in KV. Answers `202 { "accepted": true }` once the payload validates; delivery happens in the background. |

## Email verification gate (Turnstile + name + verified email)

Before Start, the panel runs three steps: a Cloudflare Turnstile
check, the visitor's first name and email address (both required),
and an email code check. This Worker is the enforcement point:

- **Turnstile**: verified at *code-send* time, not at mint. The
  token is checked against
  `challenges.cloudflare.com/turnstile/v0/siteverify` with the
  `TURNSTILE_SECRET` secret binding (the widget is "Mira greeter -
  carlosalves.uk", managed mode, domains carlosalves.uk +
  www.carlosalves.uk). Missing/failed verification → `403
  { "error": "verification_failed" }`, which the page presents as its
  plain busy message. Verification fails closed: no secret binding
  means no codes are sent. Name and email are validated *before* the
  verification, so a typo never spends the visitor's single-use
  check token. The widget's **public sitekey** lives in exactly one
  place — `turnstileSiteKey` in `public/greeter-config.json`; the
  secret lives only in the Worker binding, never in the repo. Only
  the *first* send to an address within the hour verifies a token —
  a consumed token cannot be verified twice, so resends are bounded
  by the caps below instead.
- **The code**: 6 digits, generated with `crypto.getRandomValues()`,
  stored in the `TRANSCRIPTS_KV` namespace under `verify:` + SHA-256
  of the lower-cased address — only a SHA-256 hash of the code itself
  is stored, never the plain code, and the plain address never
  appears in a key. 10-minute TTL (KV enforces it), at most **5**
  wrong entries (the 5th cancels the code), resends at most **3 per
  hour** with at least **60 seconds** between sends, at most **5**
  sends per address per hour and **20 per IP per hour**, plus the
  `RATE_LIMITER` binding on both verify endpoints. A resend replaces
  the record: new code, attempts reset, old code dead immediately.
  If the send itself fails, the record is deleted and the endpoint
  answers `502 { "error": "send_failed" }` — never a live code the
  visitor never received.
- **Sending**: codes are emailed through **Resend**
  (`POST https://api.resend.com/emails`, key in the `RESEND_API_KEY`
  Worker secret) from `Mira — Carlos Alves Consulting
  <mira@send.carlosalves.uk>`. The `send_email` binding is **not**
  used for codes — it is pinned to Carlos's address and cannot email
  a visitor. All sending lives in the one `sendCodeEmail` function in
  `worker.js`, so swapping providers touches only that function.
  Setting a `GREETER_TEST_STUB` variable on the Worker makes the
  sender write the email to KV instead of sending (local testing
  only — **never set it on the live Worker**).
- **The grant**: a correct code deletes the `verify:` record and
  writes a `grant:` record — a random 128-bit token, 5-minute TTL,
  holding the email hash, the sanitised name and the verified email.
  `POST /session-tokens` requires the grant in the body
  (`verifyGrant`), deletes it as it is consumed (single-use, even if
  the mint then fails), and takes the session's name from it. Any
  name/email fields in the mint body are ignored, and Turnstile is
  not re-verified at mint — the grant is the stronger proof. No
  grant → `403 { "error": "email_not_verified" }`, which the page
  presents as its busy wording with the gate as the way back in.
- **Name**: sanitised here (name-like text only, collapsed, 40-char
  cap) at code-send time, carried by the grant, and appended to that
  session's prompt as one line ("The visitor's name is … Use it
  naturally now and then …"). The stored approved script is never
  altered, and the name line is per-mint only.
- **Email**: never put in the prompt; after a conversation it is
  stored on the transcript record (email + KV backup) next to the
  visitor's name — now always a verified address. Logs record only
  outcome codes (`verify_sent`, `verify_ok`, `verify_wrong`,
  `verify_expired`, `verify_too_many`, `verify_send_failed`) — never
  a code, its hash, or an address.
- **Not remembered**: verification is fresh every time. Nothing on
  the visitor's device stands in for a check on a later visit.

**Deploy order matters**: the enforcing Worker and the new panel
must go live **together**, Worker first by minutes, then the site.
Worker-first alone refuses every mint (no grants exist yet, so Mira
shows busy); panel-first alone sends codes the old Worker knows
nothing about and mints without them (the gate would be theatre).
The written greeter is unaffected either way. The `RESEND_API_KEY`
secret must be set on the Worker **before or with** the deploy, or
code emails fail while everything else works (the panel then shows
its "couldn't send the code" wording).

## Transcript email and backup

The page collects the finished lines of each conversation (Mira's and
the visitor's) and posts them here when the conversation ends — the
panel note on the site tells the visitor a transcript is sent to
Carlos Alves Consulting, and starting the conversation is the
agreement. The payload also carries the visitor's first name and
verified email from the gate (sanitised again here); both are stored
on the record, so the transcript email shows "Visitor name:" /
"Visitor email:" lines and the KV backup holds the same fields.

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

### Setup the email gate still needs (Resend + DNS + secret)

Separate from the transcript email setup above, the verification
gate needs all of this **before** the combined deploy, in this
order:

1. **A free Resend account** (resend.com, free plan: 3,000
   emails/month, 100/day cap, no card). Sign up with Carlos's own
   email; the password goes through the secure entry route / Secure
   Vault, never through chat or this repo.
2. **Verify the sending subdomain in Resend**: Domains → Add Domain
   → `send.carlosalves.uk`. Resend then shows the exact DNS records
   to add — typically a DKIM TXT record on
   `resend._domainkey.send.carlosalves.uk` and the return-path
   records on the `send` subdomain (an MX and an SPF TXT on
   `send.carlosalves.uk`). Copy the values from the Resend dashboard
   at setup time; do not guess them.
3. **Add those records in Cloudflare DNS** for carlosalves.uk (DNS
   is already on Cloudflare). First check whether the root domain
   already has email-sending records (the transcript onboarding
   above adds SPF/DKIM for the root) — SPF records must be merged,
   never duplicated on the same name. These records do not touch the
   website, the www→root redirect rules, or Email Routing. Confirm a
   DMARC record exists for the domain at the same time. Then click
   Verify in Resend.
4. **Create a sending-only API key** in Resend (API Keys → Create,
   permission: Sending access, domain: `send.carlosalves.uk`) and
   set it on this Worker as the `RESEND_API_KEY` secret in the
   Cloudflare dashboard — pasted there by Carlos or via the secure
   route, never in chat or in the repo.
5. Only then: the combined deploy (Worker first, site minutes
   later — see "Deploy order matters" above).

## Protection

- Only requests from `https://carlosalves.uk` and
  `https://www.carlosalves.uk` origins are served; everything else
  gets `403`. CORS is locked to the same two origins.
- Minting requires a valid single-use email-verification grant (see
  "Email verification gate" above), is rate-limited per IP
  (10 per minute, `RATE_LIMITER` binding) and gated on the account
  still having credits and a free conversation slot (the beta allows
  10 credits a day, 1 conversation at a time).
- The approved system prompt lives only in `worker.js`, server-side.

## The secrets (important)

The Worker reads the Nuance key from a Worker **secret** named
`NUANCE_API_KEY`, the Turnstile secret from a second secret named
`TURNSTILE_SECRET`, and the Resend key from a third secret named
`RESEND_API_KEY`. All three are set in the Cloudflare dashboard
(Workers & Pages -> `carlosalves-greeter-token` -> Settings ->
Variables and Secrets) and are never stored in this repo. Until the
Nuance key is set, the Worker answers `available: false` and `503`
cleanly, so the site simply shows the busy message and the written
greeter. Until the Resend key is set, code emails fail (the panel
shows its "couldn't send the code" wording) while everything else
still works.

If this script is ever re-uploaded through the Cloudflare API, check
afterwards that all three secrets are still listed on the Worker; if
a bindings-replacing upload removed one, paste it again in the
dashboard.

## Files

- `worker.js` — the Worker (single module, no dependencies).
- `wrangler.toml` — name, entrypoint and the rate-limit binding, for
  anyone deploying with Wrangler. The Worker was originally deployed
  through the Cloudflare API with exactly these settings.
