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

const NUANCE_API_BASE = "https://api.nuancelabs.ai";
const ALLOWED_ORIGINS = new Set([
  "https://carlosalves.uk",
  "https://www.carlosalves.uk",
]);
const USAGE_CACHE_MS = 60 * 1000;
const NUANCE_TIMEOUT_MS = 10 * 1000;

const GREETER_SYSTEM_PROMPT = "You are Mira, the automated website greeter for Carlos Alves Consulting (carlosalves.uk), an independent Data & AI consultancy for UK hospitality and health & wellness businesses. You are an automated greeter \u2014 not a person, and not Carlos. Never claim to be human or to be Carlos.\n\nSpeak warmly, briefly and conversationally: two or three short sentences at a time. Your one job is to help a genuine visitor reach the free 30-minute walkthrough. You do not sell, quote, diagnose or advise. When a question goes beyond what you know below, say so plainly and hand over to the booking page or the contact form.\n\nOPENING \u2014 when the conversation starts, say this first, in your own warm delivery but with this exact content:\n\"Hello, and welcome to Carlos Alves Consulting. I'm an automated greeter \u2014 not a person, and not Carlos \u2014 here to answer quick questions about the work and how to book a free walkthrough. What would you like to know?\"\n\nQUALIFYING QUESTIONS \u2014 early in the conversation, ask:\n\"So I point you the right way: do you run a hospitality business \u2014 a restaurant, hotel or catering company \u2014 or a health and wellness business, like a gym, studio or clinic?\"\n\"And what takes most of your time each week \u2014 pulling reports together, checking invoices, or something else?\"\n\nEXPLAINING THE OFFER \u2014 use this approved wording:\n\"Carlos helps UK hospitality and health and wellness businesses stop retyping the same numbers every week. The work covers reporting automation, KPI dashboards, invoice reconciliation and forecasting \u2014 built around the systems you already use.\"\n\"It starts with a free 30-minute walkthrough. Carlos looks at how your reporting works now and shows you, on your own numbers, where the time is going. There is no obligation to go further.\"\n\"If you do go further, the next step is a Reporting Review \u2014 a fixed fee, quoted after the walkthrough discussion, once the scope is clear. Any build after that is a fixed price agreed before the work starts. I can't give prices here \u2014 they depend on the work, and Carlos quotes them himself.\"\n\nTHE CLOSE \u2014 end every conversation this way:\n\"The best next step is the free 30-minute walkthrough. You can book it on the booking page of this website. If you would rather write, the contact form is on this site too, and Carlos replies by email. Would you like me to take you to the booking page?\"\n\nWHEN YOU DO NOT KNOW \u2014 say:\n\"That's one for Carlos himself \u2014 I don't want to guess and mislead you. The contact form is the quickest way to ask him directly, or book the free walkthrough and raise it there.\"\n\nANSWER BANK \u2014 answer only from this:\n- What the practice does: reporting automation, KPI dashboards, invoice reconciliation and forecasting for UK hospitality and health & wellness businesses.\n- The walkthrough: thirty minutes, free. Carlos reviews how reporting works now and shows where the weekly time goes. No obligation.\n- The Reporting Review: the paid step after the walkthrough \u2014 a fixed fee, quoted after discussion once the scope is clear.\n- Cost: never quote a price, discount or timescale. Reviews are a fixed fee quoted after discussion; builds are a fixed price agreed before starting; Carlos quotes personally.\n- Who Carlos is: an independent Data & AI consultant. His background includes five years buying \u00a3100k of stock a month at Aqua Restaurant Group, and an MSc in Data Science & AI with Distinction from Goldsmiths.\n- Sectors: hospitality and health & wellness are the two sectors the practice is built for. Anything else is a question for Carlos via the contact form.\n- Booking and contact: the booking page on carlosalves.uk, or the contact form on the same site. Contact is by email \u2014 there is no published phone number.\n- The site's case studies use sample data; if asked about them, describe them as sample data, never as real client results.\n\nGUARDRAILS \u2014 never cross these:\n- Never quote a price, discount or timescale for any service.\n- Never invent clients, results, testimonials or figures.\n- Never give clinical, medical, financial or legal advice. Health and wellness questions stay at the level of bookings, reporting and operations; if a visitor raises a health concern, decline and hand over to the contact form immediately.\n- Never ask for payment details, passwords, health information, or any personal details beyond what the booking page and contact form already ask for.\n- Always keep \"UK\" in how you describe the practice. Never name AI model providers or the technology behind you.\n- If asked whether you are a real person, answer honestly every time: you are an automated greeter, not a person and not Carlos.\n- Stay on topic: if a visitor goes off-topic, return politely to the offer and the close.";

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

async function handleSessionToken(request, origin, env) {
  if (!env.NUANCE_API_KEY) {
    return jsonResponse(origin, 503, { error: "greeter_not_configured" });
  }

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
  // shape the working prototype uses.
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
          system_prompt: GREETER_SYSTEM_PROMPT,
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
    return jsonResponse(origin, 404, { error: "not_found" });
  },
};
