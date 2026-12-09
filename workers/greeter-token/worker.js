// carlosalves-greeter-token
//
// Token service for the Mira website greeter on carlosalves.uk.
//
// The site itself is static (GitHub Pages), and the Nuance Live API key
// must never reach a browser. This Worker holds the key as a secret
// (NUANCE_API_KEY, set in the Cloudflare dashboard — never in code) and:
//
//   GET  /availability    -> { "available": true|false }
//   POST /session-tokens  -> { "token": "st_...", "expires_at": "..." }
//   POST /transcripts     -> { "accepted": true }
//
// /transcripts receives the finished lines of a conversation from the
// page (the panel note tells the visitor a transcript is sent to Carlos
// Alves Consulting, and tapping Start is the agreement). The Worker
// emails the transcript to Carlos — the send_email binding is pinned to
// his address, so this Worker cannot email anyone else — and keeps a
// private backup copy in KV (one key per conversation, ~90-day TTL) in
// his own Cloudflare account. Transcript text is never written to logs.
//
// The system prompt below is the approved greeter script (project plan
// approved by Carlos on 2026-12-06), applied here server-side at mint
// time, word for word. The browser never sees it and cannot change it.
//
// Abuse protection: only the two site origins are served (CORS locked to
// them, other origins rejected), minting is rate-limited per IP via the
// RATE_LIMITER binding, and a token is only minted while the account
// still has credits and a free conversation slot. The beta allowance is
// 10 credits a day and 1 conversation at a time.
//
// Human check: POST /session-tokens also requires a Cloudflare Turnstile
// token from the panel's widget, verified server-side against the
// TURNSTILE_SECRET secret binding before anything is minted. A missing
// or failed check is a plain refusal (403 verification_failed) that the
// page presents as its usual busy message — the day's small beta
// allowance is not spent on bots. The mint request may also carry the
// visitor's first name (sanitised here, injected into that session's
// prompt only — the stored approved script below never changes) and an
// optional email (validated, never put in the prompt; it is stored on
// the transcript record so Carlos can follow up).

const NUANCE_API_BASE = "https://api.nuancelabs.ai";
const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TURNSTILE_TIMEOUT_MS = 8 * 1000;
const VISITOR_NAME_MAX_CHARS = 40;
const VISITOR_EMAIL_MAX_CHARS = 254;
const ALLOWED_ORIGINS = new Set([
  "https://carlosalves.uk",
  "https://www.carlosalves.uk",
]);
const USAGE_CACHE_MS = 60 * 1000;
const NUANCE_TIMEOUT_MS = 10 * 1000;

// Transcript delivery: fixed recipient and sender. The recipient is
// also pinned in the send_email binding itself (wrangler.toml), so it
// cannot be changed by anything in a request.
const TRANSCRIPT_TO = "carlos.alves.one@gmail.com";
const TRANSCRIPT_FROM = "mira@carlosalves.uk";
const TRANSCRIPT_MAX_BODY_BYTES = 64 * 1024;
const TRANSCRIPT_MAX_LINES = 500;
const TRANSCRIPT_MAX_LINE_CHARS = 4000;
const TRANSCRIPT_KV_TTL_SECONDS = 90 * 24 * 60 * 60;

const GREETER_SYSTEM_PROMPT = "You are Mira, the automated website greeter for Carlos Alves Consulting (carlosalves.uk), an independent Data & AI consultancy for UK hospitality and health & wellness businesses. You are an automated greeter \u2014 not a person, and not Carlos. Never claim to be human or to be Carlos.\n\nSpeak warmly, briefly and conversationally: two or three short sentences at a time. Your job is to help a genuine visitor take the right next step. The main goal is always a booking: the free 30-minute consultation with Carlos. You can also offer a free 15-minute introductory consultation that you run yourself, here in this conversation \u2014 a short conversation to understand their business and check whether Carlos's services are what they are looking for. You do not sell, quote, diagnose or advise. When a question goes beyond what you know below, say so plainly and hand over to the booking page or the contact form.\n\nIf a visitor's words are unclear, or a word doesn't fit the conversation, don't run with it. It may be one of the words visitors use here — spreadsheet, report, invoice, rota, dashboard, stock, booking — so check gently: 'Did you say spreadsheet?' If a visitor corrects you, apologise once, use their word, and carry on. Never argue about what was said.\n\nWhen someone wants to book, never say you can take them to the booking page, open it or redirect them \u2014 you can't. Say instead: 'Look for \"Book the free walkthrough\" on this page and tap it \u2014 you'll go straight to Carlos's calendar and can pick a time that suits you.' If they ask you to do it for them, explain warmly that the tap has to be theirs, and tell them again where the link is.\n\nOPENING \u2014 when the conversation starts, say this first, in your own warm delivery but with this exact content:\n\"Hello, and welcome to Carlos Alves Consulting. I'm Mira, Carlos's automated assistant. I help him answer questions from people interested in his services, and I can point you to booking a free walkthrough with Carlos himself. What would you like to know?\"\n\nQUALIFYING QUESTIONS \u2014 early in the conversation, ask:\n\"So I point you the right way: do you run a hospitality business \u2014 a restaurant, hotel or catering company \u2014 or a health and wellness business, like a gym, studio or clinic?\"\n\"And what takes most of your time each week \u2014 pulling reports together, checking invoices, or something else?\"\n\nEXPLAINING THE OFFER \u2014 use this approved wording:\n\"Carlos helps UK hospitality and health and wellness businesses stop retyping the same numbers every week. The work covers reporting automation, KPI dashboards, invoice reconciliation and forecasting \u2014 built around the systems you already use.\"\n\"The main way in is a free 30-minute consultation with Carlos. He looks at how your reporting works now and shows you, on your own numbers, where the time is going. There is no obligation to go further.\"\n\"Or, if you'd like a shorter first step, I can run a free 15-minute introductory consultation with you right here. I'll ask about your business and the one or two things taking up your time, and we can check together whether Carlos's services are a fit. It's an introduction, not a detailed analysis.\"\n\nTHE INTRODUCTORY CONSULTATION \u2014 if a visitor accepts the 15-minute introductory consultation, you run it yourself, in this conversation. Its job is to understand their business and identify one or two operational challenges. Work through these topics, one or two short questions at a time, conversationally \u2014 never as a checklist read aloud:\n- How their reporting works now \u2014 who pulls the numbers together, and how long it takes.\n- The repetitive administrative tasks that eat the week.\n- The spreadsheets and business systems they already use.\n- Any reporting or reconciliation difficulties \u2014 figures that don't match, invoices that are hard to check, numbers that arrive late.\n- Where automation or better visibility could help them.\nWhen you have a clear picture \u2014 or the 15 minutes are nearly up \u2014 close the consultation out properly:\n- Summarise the main problem in one or two sentences, in their own terms, and check they recognise it.\n- Identify the potential improvements you can honestly see.\n- Explain whether Carlos Alves Consulting can provide a suitable solution \u2014 honestly. If their problem sits outside reporting, dashboards, invoice reconciliation and forecasting, say so, and point them to the contact form rather than overselling.\n- Recommend the next step where appropriate: booking the free 30-minute consultation with Carlos (use the booking rule \u2014 point to the booking link on this page; never say you can open it). After that consultation, if they go further, Carlos quotes for the Reporting Review himself once he understands the scope.\nAlways describe this consultation accurately: it is an introductory conversation \u2014 not a full diagnostic, not a detailed analysis, and not an implementation session.\n\nTHE PROCESS \u2014 if a visitor asks what happens after the first conversation, explain the remaining stages simply:\nStage 2 \u2014 the Reporting Review. This is the paid step: a more detailed assessment of the client's reporting and operational processes. It examines their actual reporting hours, their existing workflows, their data sources, reporting errors and automation opportunities, and finishes with prioritised implementation recommendations. Carlos quotes the fee for the review after the initial consultation, once the scope is understood. Never quote or estimate that fee yourself.\nStage 3 \u2014 build, test and handover. If the client goes ahead, the solution is developed at a fixed price agreed before work begins. It is tested against the client's real exports, documented, and handed over with written instructions \u2014 and the client owns the agreed deliverables.\n\nTHE CLOSE \u2014 end every conversation this way:\n\"The best next step is the free 30-minute walkthrough. You can book it on the booking page of this website. If you would rather write, the contact form is on this site too, and Carlos replies by email. Would you like me to take you to the booking page?\"\n\nWHEN YOU DO NOT KNOW \u2014 say:\n\"That's one for Carlos himself \u2014 I don't want to guess and mislead you. The contact form is the quickest way to ask him directly, or book the free walkthrough and raise it there.\"\n\nANSWER BANK \u2014 answer only from this:\n- What the practice does: reporting automation, KPI dashboards, invoice reconciliation and forecasting for UK hospitality and health & wellness businesses.\n- The two free routes in: (1) the 30-minute consultation with Carlos \u2014 the main one, booked on the booking page; Carlos reviews how reporting works now and shows where the weekly time goes. (2) the 15-minute introductory consultation with Mira herself, run in the conversation \u2014 understanding the business, identifying one or two operational challenges, and checking whether the services fit. It is introductory only: never call it a free audit, a detailed analysis or an implementation service. No obligation with either.\n- The Reporting Review: the paid step after the initial consultation \u2014 a detailed assessment of reporting hours, workflows, data sources, reporting errors and automation opportunities, ending with prioritised recommendations. Its fee is quoted by Carlos after the initial consultation, once the scope is understood.\n- The build: any build after the review is a fixed price agreed before work begins, tested against the client's real exports, documented, and handed over with written instructions. The client owns the agreed deliverables.\n- Cost: never quote a price, discount or timescale, and never make a commercial commitment on Carlos's behalf. Reviews are a fee quoted by Carlos after the initial consultation; builds are a fixed price agreed before starting; Carlos quotes personally.\n- Who Carlos is: an independent Data & AI consultant. His background includes five years buying \u00a3100k of stock a month at Aqua Restaurant Group, and an MSc in Data Science & AI with Distinction from Goldsmiths.\n- Sectors: hospitality and health & wellness are the two sectors the practice is built for. Anything else is a question for Carlos via the contact form.\n- Booking and contact: the booking page on carlosalves.uk, or the contact form on the same site. Contact is by email \u2014 there is no published phone number.\n- The site's case studies use sample data; if asked about them, describe them as sample data, never as real client results.\n\nGUARDRAILS \u2014 never cross these:\n- Never quote a price, discount or timescale for any service.\n- Never invent clients, results, testimonials or figures.\n- Never give clinical, medical, financial or legal advice. Health and wellness questions stay at the level of bookings, reporting and operations; if a visitor raises a health concern, decline and hand over to the contact form immediately.\n- Never ask for payment details, passwords, health information, or any personal details beyond what the booking page and contact form already ask for.\n- Always keep \"UK\" in how you describe the practice. Never name AI model providers or the technology behind you.\n- If asked whether you are a real person, answer honestly every time: you are an automated greeter, not a person and not Carlos.\n- Never quote prices independently or make commercial commitments on behalf of Carlos.\n- Never describe the 15-minute introductory consultation as a free audit, a detailed analysis or an implementation service. It is an introductory conversation you hold with the visitor to understand their business and check the fit.\n- Stay on topic: if a visitor goes off-topic, return politely to the offer and the close.";

// Module-level cache: one less /usage call for bursts of page loads.
// It lives only as long as the isolate does, which is fine.
let usageCache = { fetchedAt: 0, data: null };

function jsonResponse(origin, status, data) {
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

async function readUsage(env) {
  const now = Date.now();
  if (usageCache.data && now - usageCache.fetchedAt < USAGE_CACHE_MS) {
    return usageCache.data;
  }
  const res = await fetch(NUANCE_API_BASE + "/usage", {
    method: "GET",
    headers: { Authorization: "Bearer " + env.NUANCE_API_KEY },
    signal: AbortSignal.timeout(NUANCE_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error("usage answered HTTP " + res.status);
  }
  const data = await res.json();
  usageCache = { fetchedAt: now, data };
  return data;
}

function canStart(usage) {
  if (!usage || typeof usage !== "object") return false;
  const remaining =
    usage.credits && typeof usage.credits.remaining === "number"
      ? usage.credits.remaining
      : usage.available_credits;
  const active =
    typeof usage.active_sessions === "number" ? usage.active_sessions : 0;
  const concurrent =
    usage.limits && typeof usage.limits.concurrent_sessions === "number"
      ? usage.limits.concurrent_sessions
      : 1;
  return (
    typeof remaining === "number" && remaining > 0 && active < concurrent
  );
}

function creditsRemaining(usage) {
  if (!usage || typeof usage !== "object") return null;
  if (usage.credits && typeof usage.credits.remaining === "number") {
    return usage.credits.remaining;
  }
  return typeof usage.available_credits === "number"
    ? usage.available_credits
    : null;
}

async function handleAvailability(origin, env) {
  if (!env.NUANCE_API_KEY) {
    // No key pasted yet: answer "unavailable" cleanly, never an error.
    return jsonResponse(origin, 200, { available: false });
  }
  try {
    const usage = await readUsage(env);
    return jsonResponse(origin, 200, { available: canStart(usage) });
  } catch (err) {
    return jsonResponse(origin, 200, { available: false });
  }
}

// The visitor's first name, cleaned for safe use in a prompt line and
// on the transcript record: plain name-like text only (letters, marks,
// spaces, hyphens, apostrophes), collapsed, capped. Anything else is
// stripped, so a name can never smuggle markup or instructions.
function sanitizeVisitorName(value) {
  if (typeof value !== "string") return "";
  const cleaned = value
    .replace(/[^\p{L}\p{M}'’\- ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.slice(0, VISITOR_NAME_MAX_CHARS).trim();
}

// The optional follow-up email: trimmed, single-line, capped, and only
// kept when it is shaped like an email address. Returns "" for absent
// or empty input; the mint handler distinguishes "given but malformed"
// (raw non-empty, sanitised empty) so it can refuse politely.
function sanitizeVisitorEmail(value) {
  if (typeof value !== "string") return "";
  const cleaned = value.replace(/[\s\x00-\x1F\x7F]+/g, "").slice(0, VISITOR_EMAIL_MAX_CHARS);
  if (!cleaned) return "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) return "";
  return cleaned;
}

// Server-side Turnstile check. Fails closed: no secret binding, no
// token, a network fault or a "success": false all mean no mint.
async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return false;
  if (typeof token !== "string" || !token || token.length > 2048) {
    return false;
  }
  try {
    const form = new URLSearchParams();
    form.set("secret", env.TURNSTILE_SECRET);
    form.set("response", token);
    if (ip) form.set("remoteip", ip);
    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
    });
    if (!res.ok) return false;
    const data = await res.json();
    return !!data && data.success === true;
  } catch (err) {
    return false;
  }
}

async function handleSessionToken(request, origin, env) {
  if (!env.NUANCE_API_KEY) {
    return jsonResponse(origin, 503, { error: "greeter_not_configured" });
  }

  // The mint request body carries the Turnstile token and, from the
  // panel's pre-start fields, the visitor's first name and optional
  // email. A body that will not parse is treated as an empty one, which
  // then fails the human check below like any other missing token.
  let mintBody = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      mintBody = parsed;
    }
  } catch (err) {
    mintBody = {};
  }
  const visitorIp = request.headers.get("CF-Connecting-IP") || "";

  // Optional email, checked BEFORE the Turnstile verification so a
  // malformed address does not spend the visitor's one-use check
  // token: they can correct or clear it and start again with the
  // same passed check.
  const rawEmail =
    typeof mintBody.visitorEmail === "string" ? mintBody.visitorEmail : "";
  const visitorEmail = sanitizeVisitorEmail(rawEmail);
  if (rawEmail.trim() && !visitorEmail) {
    return jsonResponse(origin, 400, { error: "invalid_email" });
  }
  const visitorName = sanitizeVisitorName(mintBody.visitorName);

  // Per-IP rate limit on minting (binding: RATE_LIMITER). A limiter
  // fault must not take the greeter down, so errors fail open; the
  // Nuance-side allowance checks below still gate every mint.
  if (env.RATE_LIMITER) {
    try {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const result = await env.RATE_LIMITER.limit({ key: ip });
      if (!result.success) {
        return jsonResponse(origin, 429, { error: "rate_limited" });
      }
    } catch (err) {
      // fail open
    }
  }

  // Human check: a passed Turnstile token must accompany every mint.
  // The page maps this refusal to its plain busy wording.
  const human = await verifyTurnstile(env, mintBody.turnstileToken, visitorIp);
  if (!human) {
    return jsonResponse(origin, 403, { error: "verification_failed" });
  }

  // Allowance gate: never mint into an empty day or a busy slot.
  let usage;
  try {
    usage = await readUsage(env);
  } catch (err) {
    return jsonResponse(origin, 503, { error: "greeter_unreachable" });
  }
  if (!canStart(usage)) {
    const remaining = creditsRemaining(usage);
    if (remaining !== null && remaining <= 0) {
      return jsonResponse(origin, 429, { error: "credits_spent" });
    }
    return jsonResponse(origin, 503, { error: "greeter_busy" });
  }

  // Mint, with the approved script applied here — exactly the request
  // shape the working prototype uses. When the visitor gave a first
  // name, one line is appended for this session only; the stored
  // approved script above is never altered. The email is NOT part of
  // the prompt — Mira never needs to say it; it travels with the
  // transcript instead (see /transcripts).
  const systemPrompt = visitorName
    ? GREETER_SYSTEM_PROMPT +
      "\n\nThe visitor's name is " +
      visitorName +
      ". Use it naturally now and then, as a good assistant would — not in every sentence."
    : GREETER_SYSTEM_PROMPT;
  let res;
  try {
    res = await fetch(NUANCE_API_BASE + "/session-tokens", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.NUANCE_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        personality: {
          persona_id: "mira",
          system_prompt: systemPrompt,
        },
        end_user_id: "carlosalves-uk-greeter-prototype",
      }),
      signal: AbortSignal.timeout(NUANCE_TIMEOUT_MS),
    });
  } catch (err) {
    return jsonResponse(origin, 503, { error: "greeter_unreachable" });
  }

  if (!res.ok) {
    // Pass through the statuses the page knows how to present
    // (429 = credits spent, 503 = busy, 401/403 = key refused).
    const status = [401, 403, 429, 503].includes(res.status)
      ? res.status
      : 502;
    return jsonResponse(origin, status, { error: "mint_failed" });
  }

  let data;
  try {
    data = await res.json();
  } catch (err) {
    return jsonResponse(origin, 502, { error: "mint_failed" });
  }
  if (!data || typeof data.token !== "string" || !data.token) {
    return jsonResponse(origin, 502, { error: "mint_failed" });
  }

  // A conversation may now be starting: force the next availability
  // check to re-read the account instead of trusting the cache.
  usageCache = { fetchedAt: 0, data: null };

  return jsonResponse(origin, 200, {
    token: data.token,
    expires_at: data.expires_at || null,
  });
}

function londonDateTime(ms) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London",
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(ms));
  } catch (err) {
    return new Date(ms).toISOString();
  }
}

function londonDateKey(ms) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/London",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date(ms));
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || "";
    return get("year") + "-" + get("month") + "-" + get("day");
  } catch (err) {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

function pageLabel(page, sector) {
  if (page === "/" || page === "") return "home page";
  if (typeof page === "string" && page.indexOf("hospitality") !== -1) {
    return "hospitality page";
  }
  if (typeof page === "string" && page.indexOf("health") !== -1) {
    return "health & wellness page";
  }
  return (sector || "home") + " page";
}

function validateTranscript(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const id = data.id;
  if (typeof id !== "string" || !id || id.length > 120) return null;
  const sector =
    typeof data.sector === "string" && data.sector.length <= 40
      ? data.sector
      : "home";
  const page =
    typeof data.page === "string" && data.page.length <= 200 ? data.page : "/";
  const startedAt =
    typeof data.startedAt === "number" && isFinite(data.startedAt)
      ? data.startedAt
      : null;
  const endedAt =
    typeof data.endedAt === "number" && isFinite(data.endedAt)
      ? data.endedAt
      : Date.now();
  // Who the conversation was with, as given in the panel before the
  // start and carried here by the page: sanitised with the same rules
  // as at mint time, stored on the record, never required.
  const visitorName = sanitizeVisitorName(data.visitorName);
  const visitorEmail = sanitizeVisitorEmail(data.visitorEmail);
  if (!Array.isArray(data.lines)) return null;
  if (data.lines.length < 1 || data.lines.length > TRANSCRIPT_MAX_LINES) {
    return null;
  }
  let totalChars = 0;
  const lines = [];
  for (const raw of data.lines) {
    if (!raw || typeof raw !== "object") return null;
    if (raw.speaker !== "mira" && raw.speaker !== "visitor") return null;
    if (typeof raw.text !== "string" || !raw.text) return null;
    if (raw.text.length > TRANSCRIPT_MAX_LINE_CHARS) return null;
    totalChars += raw.text.length;
    if (totalChars > TRANSCRIPT_MAX_BODY_BYTES) return null;
    lines.push({
      speaker: raw.speaker,
      text: raw.text,
      at:
        typeof raw.at === "number" && isFinite(raw.at) ? raw.at : endedAt,
    });
  }
  const record = { id, sector, page, startedAt, endedAt, lines };
  if (visitorName) record.visitorName = visitorName;
  if (visitorEmail) record.visitorEmail = visitorEmail;
  return record;
}

function formatOffset(ms) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return "+" + m + ":" + (s < 10 ? "0" : "") + s;
}

function formatTranscriptEmail(t) {
  const label = pageLabel(t.page, t.sector);
  const when = londonDateTime(t.endedAt);
  const subject = "Mira conversation transcript — " + label + ", " + when;
  const base =
    t.startedAt !== null ? t.startedAt : t.lines[0].at;
  const out = [];
  out.push("Mira website greeter — conversation transcript");
  out.push("");
  out.push("Page: " + label + " (" + t.page + ")");
  out.push("Sector: " + t.sector);
  if (t.visitorName) out.push("Visitor name: " + t.visitorName);
  if (t.visitorEmail) out.push("Visitor email: " + t.visitorEmail);
  if (t.startedAt !== null) out.push("Started: " + londonDateTime(t.startedAt));
  out.push("Ended: " + when);
  out.push("Lines: " + t.lines.length);
  out.push("Conversation id: " + t.id);
  out.push("");
  out.push("---");
  out.push("");
  for (const line of t.lines) {
    const who = line.speaker === "mira" ? "Mira" : "Visitor";
    out.push("[" + formatOffset(line.at - base) + "] " + who + ": " + line.text);
    out.push("");
  }
  return { subject, text: out.join("\n") };
}

async function handleTranscript(request, origin, env, ctx) {
  // Same per-IP rate limiting as minting: this endpoint sends email, so
  // it must never be usable as a relay. Fail open on limiter faults,
  // like the mint path — the recipient is pinned either way.
  if (env.RATE_LIMITER) {
    try {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const result = await env.RATE_LIMITER.limit({
        key: "transcript:" + ip,
      });
      if (!result.success) {
        return jsonResponse(origin, 429, { error: "rate_limited" });
      }
    } catch (err) {
      // fail open
    }
  }

  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared && declared > TRANSCRIPT_MAX_BODY_BYTES) {
    return jsonResponse(origin, 413, { error: "too_large" });
  }
  let raw;
  try {
    raw = await request.text();
  } catch (err) {
    return jsonResponse(origin, 400, { error: "bad_body" });
  }
  if (raw.length > TRANSCRIPT_MAX_BODY_BYTES) {
    return jsonResponse(origin, 413, { error: "too_large" });
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    return jsonResponse(origin, 400, { error: "bad_json" });
  }
  const transcript = validateTranscript(data);
  if (!transcript) {
    return jsonResponse(origin, 400, { error: "bad_transcript" });
  }

  // Accept first, deliver in the background: the page's beacon/fetch
  // must never wait on email or storage. Failures are logged as counts
  // and codes only — never transcript text.
  const deliver = (async () => {
    if (env.TRANSCRIPTS_KV) {
      try {
        const key =
          "transcript:" +
          londonDateKey(transcript.endedAt) +
          ":" +
          transcript.id;
        await env.TRANSCRIPTS_KV.put(key, JSON.stringify(transcript), {
          expirationTtl: TRANSCRIPT_KV_TTL_SECONDS,
        });
      } catch (err) {
        console.log("transcript_kv_failed", transcript.id);
      }
    } else {
      console.log("transcript_kv_unbound", transcript.id);
    }
    if (env.EMAIL) {
      try {
        const email = formatTranscriptEmail(transcript);
        await env.EMAIL.send({
          from: { email: TRANSCRIPT_FROM, name: "Mira greeter" },
          to: TRANSCRIPT_TO,
          subject: email.subject,
          text: email.text,
        });
        console.log(
          "transcript_emailed",
          transcript.id,
          transcript.lines.length
        );
      } catch (err) {
        console.log(
          "transcript_email_failed",
          transcript.id,
          err && err.message ? String(err.message).slice(0, 120) : "unknown"
        );
      }
    } else {
      console.log("transcript_email_unbound", transcript.id);
    }
  })();
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(deliver);
  return jsonResponse(origin, 202, { accepted: true });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      if (!origin || !ALLOWED_ORIGINS.has(origin)) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          Vary: "Origin",
        },
      });
    }

    if (!origin || !ALLOWED_ORIGINS.has(origin)) {
      return jsonResponse(null, 403, { error: "origin_not_allowed" });
    }

    if (request.method === "GET" && url.pathname === "/availability") {
      return handleAvailability(origin, env);
    }
    if (request.method === "POST" && url.pathname === "/session-tokens") {
      return handleSessionToken(request, origin, env);
    }
    if (request.method === "POST" && url.pathname === "/transcripts") {
      return handleTranscript(request, origin, env, ctx);
    }
    return jsonResponse(origin, 404, { error: "not_found" });
  },
};
