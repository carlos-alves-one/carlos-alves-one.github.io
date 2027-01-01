/* Website greeter (Mira) — page-side loader and state machine.
 *
 * Design rules (from the approved resilience plan):
 * - The written greeter is plain HTML in the page; this script only drives
 *   the live panel. If anything here fails, the page is exactly as it was.
 * - Before a Start button is offered, a pre-check asks the token service
 *   whether a conversation can start (allowance left, nobody else talking).
 *   If the check fails, the visitor sees the busy message straight away.
 * - Human check + introductions + email gate: once the pre-check passes,
 *   the panel runs a Cloudflare Turnstile check (sitekey in
 *   /greeter-config.json), then asks the visitor's first name and email
 *   address — both required. "Send my code" asks the token service to
 *   email a 6-digit code to that address (the service verifies the
 *   Turnstile token server-side at that point, so bots never reach the
 *   email step); the visitor types the code back, the service confirms
 *   it and issues a short-lived single-use grant, and only then does
 *   Start run — the live bundle passes the grant with the mint request
 *   and the service mints only against a valid grant, taking the name
 *   and verified email from the grant rather than from the page. The
 *   verification is not kept: after each conversation the widget is
 *   reset and a second conversation goes through the whole gate again.
 *   Check tokens are single-use: after a code has been sent (and after
 *   each conversation) the widget is reset, so a fresh check precedes
 *   every new gate run. If the Turnstile script cannot load, or the
 *   check errors or expires, the panel falls back to the busy message —
 *   never a broken control, and never a raw error shown to a visitor.
 * - Click-to-start only. Nothing autoplays, nothing auto-retries: retries
 *   would burn the day's small beta allowance.
 * - The browser never holds the Nuance API key. A separate token service
 *   (config.mintBaseUrl) keeps the key server-side and hands this page a
 *   short-lived, one-conversation token. The heavy calling library
 *   (/greeter/greeter-live.js) is loaded only after a visitor clicks Start.
 * - Kill switch: /greeter-config.json "enabled": false removes Start
 *   and the choice bar on every page and shows the panel's plain
 *   not-available notice instead; the written greeter stays.
 * - Transcript: the finished lines of a conversation (Mira's from the
 *   bundle's onAgentLine, the visitor's from onUserLine) are collected in
 *   memory and, when the conversation ends — or the tab closes — posted
 *   once to the token service's /transcripts endpoint, which emails them
 *   to Carlos (the panel note tells the visitor this and Start is the
 *   agreement). A failed send is silent and never affects the page.
 * - Choice bar: a slim bar inside the site header (markup in the header,
 *   styles in greeter.css) offering "Look around the site" or "Talk to
 *   Mira". It is revealed only after the same config check below confirms
 *   the greeter is enabled, so the kill switch removes the bar too and a
 *   visitor never meets a dead "Talk" route. While shown, <html> carries
 *   .gr-bar-on, which adds the bar's height to the site's anchor offsets
 *   (see --grbar in greeter.css); dismissing the bar (either button choice
 *   "Look around the site" or the ✕) hides it for the rest of the visit
 *   (sessionStorage) and the offsets fall back to normal.
 */
(function () {
  "use strict";

  var CONFIG_URL = "/greeter-config.json";
  var LIVE_BUNDLE_URL = "/greeter/greeter-live.js?v=20270101-eg1";
  var TURNSTILE_API_URL =
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  var PRE_CHECK_TIMEOUT_MS = 6000;
  var CODE_REQUEST_TIMEOUT_MS = 20000;
  var START_TIMEOUT_MS = 45000;

  function $(root, sel) {
    return root.querySelector(sel);
  }

  function fetchWithTimeout(url, options, timeoutMs) {
    var controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = null;
    var opts = options || {};
    if (controller) {
      opts.signal = controller.signal;
      timer = setTimeout(function () {
        controller.abort();
      }, timeoutMs);
    }
    return fetch(url, opts).then(
      function (res) {
        if (timer) clearTimeout(timer);
        return res;
      },
      function (err) {
        if (timer) clearTimeout(timer);
        throw err;
      }
    );
  }

  var liveBundlePromise = null;
  function loadLiveBundle() {
    if (window.GreeterLive) return Promise.resolve();
    if (!liveBundlePromise) {
      liveBundlePromise = new Promise(function (resolve, reject) {
        var script = document.createElement("script");
        var timer = setTimeout(function () {
          reject(new Error("live bundle timed out"));
        }, 20000);
        script.src = LIVE_BUNDLE_URL;
        script.async = true;
        script.onload = function () {
          clearTimeout(timer);
          if (window.GreeterLive) resolve();
          else reject(new Error("live bundle missing GreeterLive"));
        };
        script.onerror = function () {
          clearTimeout(timer);
          reject(new Error("live bundle failed to load"));
        };
        document.head.appendChild(script);
      });
    }
    return liveBundlePromise;
  }

  function initGreeter(root) {
    var sector = root.getAttribute("data-sector") || "home";
    var livePanel = $(root, "[data-gr-live]");
    var video = $(root, "[data-gr-video]");
    var audio = $(root, "[data-gr-audio]");
    var stageNote = $(root, "[data-gr-stage-note]");
    var caption = $(root, "[data-gr-caption]");
    var status = $(root, "[data-gr-status]");
    var startBtn = $(root, "[data-gr-start]");
    var endBtn = $(root, "[data-gr-end]");
    var busy = $(root, "[data-gr-busy]");
    var gateEl = $(root, "[data-gr-gate]");
    var turnstileMount = $(root, "[data-gr-turnstile]");
    var fieldsEl = $(root, "[data-gr-fields]");
    var nameInput = $(root, "[data-gr-name]");
    var emailInput = $(root, "[data-gr-email]");
    var emailNote = $(root, "[data-gr-email-note]");
    var codeStepEl = $(root, "[data-gr-code-step]");
    var codeInput = $(root, "[data-gr-code]");
    var codeEmailEl = $(root, "[data-gr-code-email]");
    var codeNote = $(root, "[data-gr-code-note]");
    var codeCheckBtn = $(root, "[data-gr-code-check]");
    var codeResendBtn = $(root, "[data-gr-code-resend]");
    var codeChangeBtn = $(root, "[data-gr-code-change]");
    if (!livePanel || !startBtn || !endBtn || !busy || !status) return;

    // The choice bar lives in the page header, outside this section; there
    // is exactly one per page. It stays hidden until showBar() runs.
    var bar = document.querySelector("[data-gr-bar]");
    var barTalkBtn = bar ? bar.querySelector("[data-gr-bar-talk]") : null;
    var barBrowseBtn = bar ? bar.querySelector("[data-gr-bar-browse]") : null;
    var barDismissBtn = bar ? bar.querySelector("[data-gr-bar-dismiss]") : null;

    var config = null;
    var state = "checking";
    var startAttempted = false;
    var barStartWanted = false;

    // Transcript collector: finished lines only, in arrival order, each
    // stamped with the browser clock (the SDK events carry no timestamp).
    var transcriptLines = [];
    var conversationId = null;
    var conversationStartedAt = null;
    var transcriptSent = false;

    function newConversationId() {
      try {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
          return window.crypto.randomUUID();
        }
      } catch (e) {}
      return (
        "conv-" +
        Date.now().toString(36) +
        "-" +
        Math.floor(Math.random() * 1e9).toString(36)
      );
    }

    function collectLine(speaker, text) {
      if (typeof text !== "string" || !text) return;
      transcriptLines.push({ speaker: speaker, text: text, at: Date.now() });
    }

    function sendTranscript() {
      // Once per conversation, only when something was actually said,
      // and only when the token service address is known. Fire-and-forget:
      // any failure is swallowed — the visitor never sees it.
      if (transcriptSent || !conversationId || !transcriptLines.length) return;
      if (!config || !config.mintBaseUrl) return;
      transcriptSent = true;
      var url =
        config.mintBaseUrl.replace(/\/+$/, "") +
        (config.transcriptPath || "/transcripts");
      var payloadData = {
        id: conversationId,
        sector: sector,
        page: window.location.pathname,
        startedAt: conversationStartedAt,
        endedAt: Date.now(),
        lines: transcriptLines,
      };
      if (visitorNameValue) payloadData.visitorName = visitorNameValue;
      if (visitorEmailValue) payloadData.visitorEmail = visitorEmailValue;
      var payload = JSON.stringify(payloadData);
      try {
        // sendBeacon with a plain string body (text/plain) needs no CORS
        // preflight, so it still gets away during pagehide; the Worker
        // parses the body as JSON whatever the content type says.
        if (
          typeof navigator !== "undefined" &&
          typeof navigator.sendBeacon === "function" &&
          navigator.sendBeacon(url, payload)
        ) {
          return;
        }
      } catch (e) {}
      try {
        fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(function () {});
      } catch (e) {}
    }

    // A closed tab must not lose the record: flush whatever is unsent.
    window.addEventListener("pagehide", function () {
      try {
        sendTranscript();
      } catch (e) {}
    });

    // --- Pre-start gate: Turnstile check, name + email, then the code ---
    var turnstileToken = null;
    var turnstileWidgetId = null;
    // The single-use grant the token service issues once a code checks
    // out, and the address the current code was sent to. The grant is
    // what Start actually runs on; it is cleared whenever the gate
    // resets, so nothing verified is ever kept for a later visit.
    var verifyGrant = null;
    var codeSentEmail = "";
    var resendTimer = null;
    // Snapshots taken once the email is verified, so the transcript
    // records exactly the details the conversation was minted with.
    var visitorNameValue = "";
    var visitorEmailValue = "";

    // Mirror of the token service's name rule: name-like text only,
    // collapsed and capped — and the panel asks for a first name, so
    // only the first word is used.
    function sanitizeName(raw) {
      if (typeof raw !== "string") return "";
      var cleaned = raw
        .replace(/[^\p{L}\p{M}'’\- ]/gu, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 40)
        .trim();
      return cleaned ? cleaned.split(" ")[0] : "";
    }

    function setEmailNote(show) {
      if (emailNote) emailNote.hidden = !show;
    }

    // The email is required now — Mira sends the code to it — so it
    // must be present and shaped like an email address. The inline
    // note shows only for a typed-but-malformed value; an empty field
    // simply keeps the gate unready.
    function emailOk() {
      if (!emailInput) return false;
      var v = emailInput.value.trim();
      var ok = !!v && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      setEmailNote(!!v && !ok);
      return ok;
    }

    function gateReady() {
      return (
        !!turnstileToken &&
        !!sanitizeName(nameInput ? nameInput.value : "") &&
        emailOk()
      );
    }

    function workerUrl(path) {
      return config.mintBaseUrl.replace(/\/+$/, "") + path;
    }

    function setCodeNote(text) {
      if (!codeNote) return;
      codeNote.textContent = text || "";
      codeNote.hidden = !text;
    }

    // The resend link stays disabled for the cooldown the service
    // enforces between sends (60 seconds), with the seconds left in
    // its label, so a visitor can see why it is waiting.
    function startResendCooldown(seconds) {
      if (!codeResendBtn) return;
      var remaining = typeof seconds === "number" && seconds > 0 ? seconds : 60;
      codeResendBtn.disabled = true;
      codeResendBtn.textContent = "Send a new code (" + remaining + ")";
      if (resendTimer) clearInterval(resendTimer);
      resendTimer = setInterval(function () {
        remaining -= 1;
        if (remaining <= 0) {
          stopResendCooldown();
        } else {
          codeResendBtn.textContent = "Send a new code (" + remaining + ")";
        }
      }, 1000);
    }

    function stopResendCooldown() {
      if (resendTimer) {
        clearInterval(resendTimer);
        resendTimer = null;
      }
      if (codeResendBtn) {
        codeResendBtn.disabled = false;
        codeResendBtn.textContent = "Send a new code";
      }
    }

    var turnstileApiPromise = null;
    function loadTurnstileApi() {
      if (window.turnstile) return Promise.resolve();
      if (!turnstileApiPromise) {
        turnstileApiPromise = new Promise(function (resolve, reject) {
          var timer = setTimeout(function () {
            reject(new Error("turnstile timed out"));
          }, 15000);
          var script = document.createElement("script");
          script.src = TURNSTILE_API_URL;
          script.async = true;
          script.onload = function () {
            var tries = 0;
            (function poll() {
              if (window.turnstile) {
                clearTimeout(timer);
                resolve();
              } else if (++tries > 50) {
                clearTimeout(timer);
                reject(new Error("turnstile missing"));
              } else {
                setTimeout(poll, 100);
              }
            })();
          };
          script.onerror = function () {
            clearTimeout(timer);
            reject(new Error("turnstile failed to load"));
          };
          document.head.appendChild(script);
        });
      }
      return turnstileApiPromise;
    }

    // The check could not be completed (script blocked, widget error,
    // token expired): the panel degrades to the plain busy wording,
    // exactly like every other failure in this loader.
    function onTurnstileDead() {
      turnstileToken = null;
      if (turnstileWidgetId !== null && window.turnstile) {
        try {
          window.turnstile.reset(turnstileWidgetId);
        } catch (e) {}
      }
      if (state === "verify" || state === "ready") showBusy();
    }

    function renderTurnstile() {
      if (!turnstileMount || !config || !config.turnstileSiteKey) return;
      loadTurnstileApi().then(
        function () {
          if (state !== "verify" || turnstileWidgetId !== null) return;
          try {
            turnstileWidgetId = window.turnstile.render(turnstileMount, {
              sitekey: config.turnstileSiteKey,
              theme: "dark",
              callback: function (token) {
                turnstileToken = token;
                if (fieldsEl) fieldsEl.hidden = false;
                setStatus(
                  "Thanks — that's the human check done. Now, who is Mira talking to? Your first name and your email — Mira sends a short code to the email to check it's yours."
                );
                refreshGate();
              },
              "expired-callback": function () {
                onTurnstileDead();
              },
              "error-callback": function () {
                onTurnstileDead();
              },
            });
          } catch (e) {
            onTurnstileDead();
          }
        },
        function () {
          onTurnstileDead();
        }
      );
    }

    // Check tokens are single-use: once a code has been sent (or a
    // conversation has ended), the widget resets and the fields hide
    // until a fresh check passes. The whole gate resets with it — the
    // code step collapses and any grant is dropped, so a later start
    // goes through the full gate again. Typed values stay in the
    // inputs.
    function resetTurnstile() {
      turnstileToken = null;
      verifyGrant = null;
      codeSentEmail = "";
      if (turnstileWidgetId !== null && window.turnstile) {
        try {
          window.turnstile.reset(turnstileWidgetId);
        } catch (e) {}
      }
      if (fieldsEl) fieldsEl.hidden = true;
      if (codeStepEl) codeStepEl.hidden = true;
      if (codeInput) codeInput.value = "";
      setCodeNote("");
      stopResendCooldown();
    }

    function refreshGate() {
      if (state !== "verify" && state !== "ready") return;
      if (gateReady()) {
        if (state !== "ready") showReady();
      } else if (state === "ready") {
        state = "verify";
        startBtn.hidden = true;
        endBtn.hidden = true;
        setStatus(
          turnstileToken
            ? "Add your first name and your email, and Mira can send your code."
            : "One quick check before you start."
        );
      }
    }

    // Enter the gate after a successful availability pre-check. Without
    // a sitekey in the config, or without the gate markup, no start can
    // ever verify — offer the busy wording rather than a dead control.
    function beginGate() {
      barStartWanted = false;
      if (!config || !config.turnstileSiteKey || !gateEl || !turnstileMount || !nameInput) {
        showBusy();
        return;
      }
      state = "verify";
      busy.hidden = true;
      endBtn.hidden = true;
      startBtn.hidden = true;
      gateEl.hidden = false;
      if (fieldsEl) fieldsEl.hidden = !turnstileToken;
      if (codeStepEl) codeStepEl.hidden = true;
      setStatus("Before you start, one quick check to show you're human.");
      renderTurnstile();
    }

    function setStatus(text) {
      status.textContent = text || "";
    }

    function showBusy() {
      state = "busy";
      busy.hidden = false;
      startBtn.hidden = true;
      endBtn.hidden = true;
      if (gateEl) gateEl.hidden = true;
      setStatus("");
    }

    // The fields are complete: the primary button at this stage is
    // "Send my code", not Start — the conversation itself only starts
    // once the code has checked out.
    function showReady(label) {
      state = "ready";
      busy.hidden = true;
      endBtn.hidden = true;
      startBtn.hidden = false;
      startBtn.disabled = false;
      startBtn.textContent = label || "Send my code";
      setStatus(
        "Ready when you are — tap Send my code and Mira will email you a short code to check the address is yours."
      );
      if (barStartWanted) {
        // The visitor tapped "Talk to Mira" while the pre-check was still
        // running; now that the gate can proceed, honour the tap.
        barStartWanted = false;
        setTimeout(function () {
          if (state === "ready") startBtn.click();
        }, 600);
      }
    }

    var SEND_FAILED_MESSAGE =
      "We couldn't send the code just now. Check the address is right and try again in a moment — or book the free walkthrough or use the contact form instead; both are below.";

    // Ask the token service to email a code. Used for the first send
    // (from the fields, behind the passed human check) and for resends
    // from the code step (bounded by the service's resend caps). Every
    // failure lands on plain wording from the approved set — never a
    // raw error.
    function requestCode(isResend) {
      if (!config || !config.mintBaseUrl) {
        showBusy();
        return;
      }
      var name = sanitizeName(nameInput ? nameInput.value : "");
      var email = isResend
        ? codeSentEmail
        : emailInput
          ? emailInput.value.trim()
          : "";
      if (!isResend) {
        if (state !== "ready") return;
        state = "sending";
        startBtn.disabled = true;
        startBtn.textContent = "Sending your code…";
      } else {
        setCodeNote("");
        if (codeResendBtn) codeResendBtn.disabled = true;
      }
      fetchWithTimeout(
        workerUrl(config.verifyPath || "/verify-email"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            turnstileToken: turnstileToken || "",
            visitorName: name,
            visitorEmail: email,
          }),
        },
        CODE_REQUEST_TIMEOUT_MS
      )
        .then(function (res) {
          return res
            .json()
            .catch(function () {
              return {};
            })
            .then(function (data) {
              return { status: res.status, data: data || {} };
            });
        })
        .then(
          function (result) {
            var error = result.data.error || "";
            if (result.status === 200 && result.data.sent) {
              enterCodeStep(email);
              return;
            }
            if (error === "invalid_email" || error === "invalid_name") {
              // Checked before the human check is spent, so the passed
              // check survives: show the inline note and let them fix it.
              if (!isResend) {
                setEmailNote(error === "invalid_email");
                state = "ready";
                startBtn.disabled = false;
                startBtn.textContent = "Send my code";
                if (error === "invalid_name") {
                  setStatus("Add your first name, and Mira can send your code.");
                }
              } else {
                setCodeNote(
                  "That email doesn't look quite right — use a different email to start again."
                );
                stopResendCooldown();
              }
              return;
            }
            if (result.status === 403) {
              // The human check itself was refused: the panel degrades
              // to its plain busy wording, as with every check failure.
              resetTurnstile();
              showBusy();
              return;
            }
            if (error === "resend_too_soon") {
              setCodeNote(
                "We've just sent a code to that address — give it a minute or two to arrive, then tap 'Send a new code' if it hasn't."
              );
              startResendCooldown(result.data.retryAfterSeconds || 60);
              return;
            }
            if (error === "too_many_sends") {
              if (isResend) {
                setCodeNote(
                  "That's several codes in the last hour, so we've paused sending for a bit. You can still book the free walkthrough or use the contact form below."
                );
                if (codeResendBtn) codeResendBtn.disabled = true;
              } else {
                resetTurnstile();
                state = "verify";
                setStatus(
                  "That's several codes in the last hour, so we've paused sending for a bit. You can still book the free walkthrough or use the contact form below."
                );
              }
              return;
            }
            // send_failed, rate_limited, or anything unexpected.
            if (isResend) {
              setCodeNote(
                "We couldn't send a new code just now. Wait a moment, then tap 'Send a new code' to try again."
              );
              stopResendCooldown();
            } else {
              // The passed check was spent on the attempt (or the
              // request never landed): reset to a fresh check and keep
              // the visitor oriented with the plain wording.
              resetTurnstile();
              state = "verify";
              setStatus(SEND_FAILED_MESSAGE);
            }
          },
          function () {
            // Network fault: same plain wording, never a raw error.
            if (isResend) {
              setCodeNote(
                "We couldn't send a new code just now. Wait a moment, then tap 'Send a new code' to try again."
              );
              stopResendCooldown();
            } else {
              resetTurnstile();
              state = "verify";
              setStatus(SEND_FAILED_MESSAGE);
            }
          }
        );
    }

    function enterCodeStep(email) {
      state = "code";
      codeSentEmail = email;
      verifyGrant = null;
      if (fieldsEl) fieldsEl.hidden = true;
      if (codeEmailEl) codeEmailEl.textContent = email;
      if (codeStepEl) codeStepEl.hidden = false;
      if (codeInput) codeInput.value = "";
      setCodeNote("");
      startBtn.hidden = true;
      endBtn.hidden = true;
      if (codeCheckBtn) {
        codeCheckBtn.disabled = false;
        codeCheckBtn.textContent = "Check code and start";
      }
      setStatus("Your code is on its way — type it below to start.");
      startResendCooldown(60);
      if (codeInput) {
        try {
          codeInput.focus();
        } catch (e) {}
      }
    }

    // "Use a different email": back to the fields, with a fresh human
    // check — the new address's first send needs one of its own. The
    // typed name and email stay in the inputs to be corrected.
    function changeEmail() {
      stopResendCooldown();
      if (codeStepEl) codeStepEl.hidden = true;
      resetTurnstile();
      state = "verify";
      if (gateEl) gateEl.hidden = false;
      busy.hidden = true;
      endBtn.hidden = true;
      startBtn.hidden = true;
      setStatus("Before you start, one quick check to show you're human.");
    }

    function checkCode() {
      if (state !== "code" || !config || !config.mintBaseUrl) return;
      var code = codeInput ? codeInput.value.replace(/\D/g, "").slice(0, 6) : "";
      if (code.length !== 6) {
        setCodeNote(
          "Type the 6-digit code from the email, then tap 'Check code and start'."
        );
        return;
      }
      if (codeCheckBtn) {
        codeCheckBtn.disabled = true;
        codeCheckBtn.textContent = "Checking…";
      }
      setCodeNote("");
      fetchWithTimeout(
        workerUrl(config.verifyCheckPath || "/verify-email/check"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorEmail: codeSentEmail, code: code }),
        },
        CODE_REQUEST_TIMEOUT_MS
      )
        .then(function (res) {
          return res
            .json()
            .catch(function () {
              return {};
            })
            .then(function (data) {
              return { status: res.status, data: data || {} };
            });
        })
        .then(
          function (result) {
            var error = result.data.error || "";
            if (result.status === 200 && result.data.grant) {
              // Verified. Snapshot exactly what the service confirmed,
              // then run the usual start with the grant attached.
              verifyGrant = result.data.grant;
              visitorEmailValue = result.data.visitorEmail || codeSentEmail;
              visitorNameValue = sanitizeName(
                nameInput ? nameInput.value : ""
              );
              stopResendCooldown();
              if (codeStepEl) codeStepEl.hidden = true;
              start();
              return;
            }
            if (codeCheckBtn) {
              codeCheckBtn.disabled = false;
              codeCheckBtn.textContent = "Check code and start";
            }
            if (error === "wrong_code") {
              var left =
                typeof result.data.attemptsLeft === "number"
                  ? result.data.attemptsLeft
                  : null;
              setCodeNote(
                "That code doesn't match. Check the email and try again" +
                  (left !== null
                    ? " — you have " +
                      left +
                      (left === 1 ? " try" : " tries") +
                      " left."
                    : ".")
              );
              if (codeInput) codeInput.value = "";
              return;
            }
            if (error === "code_expired") {
              setCodeNote(
                "That code has expired — codes last 10 minutes. Tap 'Send a new code' and we'll send a fresh one."
              );
              stopResendCooldown();
              return;
            }
            if (error === "too_many_attempts") {
              setCodeNote(
                "Too many tries with that code, so we've cancelled it. Send a new code to try again."
              );
              if (codeInput) codeInput.value = "";
              stopResendCooldown();
              return;
            }
            setCodeNote(
              "We couldn't check that code just now. Try again in a moment."
            );
          },
          function () {
            if (codeCheckBtn) {
              codeCheckBtn.disabled = false;
              codeCheckBtn.textContent = "Check code and start";
            }
            setCodeNote(
              "We couldn't check that code just now. Try again in a moment."
            );
          }
        );
    }

    function barDismissed() {
      try {
        return sessionStorage.getItem("gr-bar-dismissed") === "1";
      } catch (e) {
        return false;
      }
    }

    function dismissBar() {
      if (bar) bar.hidden = true;
      document.documentElement.classList.remove("gr-bar-on");
      try {
        sessionStorage.setItem("gr-bar-dismissed", "1");
      } catch (e) {}
    }

    function showBar() {
      if (!bar || barDismissed()) return;
      bar.hidden = false;
      document.documentElement.classList.add("gr-bar-on");
    }

    function talkFromBar() {
      // Bring the panel into view first (its scroll-margin keeps the
      // heading clear of header+bar), then start the same flow the
      // panel's own Start button runs. If a conversation is already live
      // or connecting, just scroll — never restart it.
      try {
        root.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (e) {
        root.scrollIntoView();
      }
      if (state === "live" || state === "connecting") return;
      if (state === "checking") {
        barStartWanted = true;
        return;
      }
      if (state === "verify") {
        // Mid-gate (human check or name still to complete): landing the
        // visitor at the panel is the whole job; they finish the steps
        // there and tap Start themselves.
        return;
      }
      if (state === "ready" || state === "failed" || state === "ended") {
        setTimeout(function () {
          if (state === "ready" || state === "failed" || state === "ended") {
            startBtn.click();
          }
        }, 700);
      }
      // busy: the panel already shows the busy message and the written
      // answers, so landing the visitor there is the whole job.
    }

    function showFailed(message) {
      state = "failed";
      busy.hidden = true;
      endBtn.hidden = true;
      startBtn.hidden = false;
      startBtn.disabled = false;
      startBtn.textContent = "Start again";
      setStatus(message);
    }

    function describeFailure(err) {
      var name = (err && err.name) || "";
      var message = (err && err.message) || "";
      var statusCode = err && typeof err.status === "number" ? err.status : 0;
      if (statusCode === 429 || statusCode === 503 || statusCode === 403) {
        return null; // busy path (403 = the mint was refused: no valid grant)
      }
      if (
        name === "MediaAccessError" ||
        name === "NotAllowedError" ||
        /microphone|media|permission|denied/i.test(message)
      ) {
        return "The microphone could not be opened. Allow microphone access for this page, then start again — or read the written version alongside.";
      }
      if (name === "ActiveSessionError") {
        return "Another conversation is still open. End it first, then start again.";
      }
      return "That start didn't work. The written answers are alongside, and the contact form reaches Carlos directly — or you can try again in a moment.";
    }

    function onEnded() {
      if (state !== "live" && state !== "connecting") return;
      state = "ended";
      resetTurnstile();
      sendTranscript();
      endBtn.hidden = true;
      startBtn.hidden = false;
      startBtn.disabled = false;
      startBtn.textContent = "Start again";
      if (stageNote) stageNote.hidden = false;
      setStatus("That conversation has ended. Start again whenever you're ready.");
    }

    function start() {
      if (state === "connecting" || state === "live") return;
      // Gate guard: no start without a verification grant. The grant
      // is issued only by the code check, so a start that arrives here
      // without one (the "Start again" button after a conversation, a
      // bar tap) routes back into the gate rather than minting blind.
      if (!verifyGrant) {
        beginGate();
        if (state === "verify") {
          setStatus(
            "The quick human check and the email code come first — they only take a moment."
          );
        }
        return;
      }
      startAttempted = true;
      transcriptLines = [];
      conversationId = newConversationId();
      conversationStartedAt = Date.now();
      transcriptSent = false;
      state = "connecting";
      busy.hidden = true;
      startBtn.hidden = true;
      endBtn.hidden = false;
      endBtn.textContent = "Cancel";
      setStatus("Connecting — allow your microphone when your browser asks.");

      var tokenUrl =
        config.mintBaseUrl.replace(/\/+$/, "") +
        (config.tokenPath || "/session-tokens");

      var watchdog = new Promise(function (_, reject) {
        setTimeout(function () {
          reject(new Error("start timed out"));
        }, START_TIMEOUT_MS);
      });

      Promise.race([
        loadLiveBundle().then(function () {
          return window.GreeterLive.start({
            tokenUrl: tokenUrl,
            sector: sector,
            turnstileToken: turnstileToken || "",
            verifyGrant: verifyGrant,
            visitorName: visitorNameValue,
            visitorEmail: visitorEmailValue,
            video: video,
            audio: audio,
            onCaption: function (text) {
              if (caption) caption.textContent = text;
            },
            onUserLine: function (text) {
              collectLine("visitor", text);
            },
            onAgentLine: function (text) {
              collectLine("mira", text);
            },
            onPresented: function () {
              if (stageNote) stageNote.hidden = true;
            },
            onEnded: function () {
              onEnded();
            },
          });
        }),
        watchdog,
      ]).then(
        function () {
          if (state !== "connecting") return;
          state = "live";
          endBtn.textContent = "End conversation";
          setStatus(
            "You're talking with Mira. She'll close by pointing you to the booking page."
          );
        },
        function (err) {
          if (window.GreeterLive) {
            try {
              window.GreeterLive.stop();
            } catch (e) {}
          }
          var busyMessage = describeFailure(err);
          if (busyMessage === null) showBusy();
          else showFailed(busyMessage);
          // The mint consumed the grant (single-use, spent whether the
          // mint worked or not), so the whole gate resets: a retry
          // verifies again from the top.
          resetTurnstile();
        }
      );
    }

    function end() {
      if (window.GreeterLive) {
        try {
          window.GreeterLive.stop();
        } catch (e) {}
      }
      onEnded();
    }

    // The primary button wears two hats: at the fields stage it sends
    // the code; everywhere else (Start again after a conversation or
    // a failed start) it runs start(), which routes back into the
    // gate when there is no grant.
    startBtn.addEventListener("click", function () {
      if (state === "ready") requestCode(false);
      else start();
    });
    endBtn.addEventListener("click", end);
    if (codeCheckBtn) codeCheckBtn.addEventListener("click", checkCode);
    if (codeResendBtn)
      codeResendBtn.addEventListener("click", function () {
        requestCode(true);
      });
    if (codeChangeBtn) codeChangeBtn.addEventListener("click", changeEmail);
    if (codeInput)
      codeInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          checkCode();
        }
      });
    if (nameInput) nameInput.addEventListener("input", refreshGate);
    if (emailInput) emailInput.addEventListener("input", refreshGate);
    if (barTalkBtn) barTalkBtn.addEventListener("click", talkFromBar);
    if (barBrowseBtn) barBrowseBtn.addEventListener("click", dismissBar);
    if (barDismissBtn) barDismissBtn.addEventListener("click", dismissBar);

    // 1) Read the site config (kill switch + token service address).
    fetchWithTimeout(
      CONFIG_URL + "?v=" + Date.now(),
      { cache: "no-store" },
      PRE_CHECK_TIMEOUT_MS
    )
      .then(function (res) {
        if (!res.ok) throw new Error("config " + res.status);
        return res.json();
      })
      .then(function (cfg) {
        config = cfg || {};
        if (config.enabled === false) {
          // Kill switch: no Start and no choice bar, so no dead "Talk"
          // route — but the panel stays visible with the plain
          // not-available notice ([data-gr-off]) rather than vanishing
          // silently, so visitors know Mira is off and why. Pages whose
          // markup predates the notice fall back to hiding the panel.
          state = "disabled";
          var offNotice = $(root, "[data-gr-off]");
          if (offNotice) {
            offNotice.hidden = false;
            busy.hidden = true;
            startBtn.hidden = true;
            endBtn.hidden = true;
            if (gateEl) gateEl.hidden = true;
            if (caption) caption.hidden = true;
            setStatus("");
            if (stageNote) {
              var stageTitle = stageNote.querySelector(".gr-stage-title");
              if (stageTitle)
                stageTitle.textContent = "Mira is not available at the moment";
            }
          } else {
            livePanel.hidden = true;
          }
          return;
        }
        // Greeter is on: offer the choice bar at the top of the page.
        showBar();
        if (!config.mintBaseUrl) {
          // No token service wired yet: never offer a Start that cannot work.
          showBusy();
          return;
        }
        // 2) Pre-check: can a conversation actually start right now?
        var availabilityUrl =
          config.mintBaseUrl.replace(/\/+$/, "") +
          (config.availabilityPath || "/availability");
        return fetchWithTimeout(
          availabilityUrl,
          { cache: "no-store" },
          PRE_CHECK_TIMEOUT_MS
        )
          .then(function (res) {
            if (!res.ok) throw new Error("availability " + res.status);
            return res.json();
          })
          .then(function (data) {
            if (data && data.available === true) beginGate();
            else showBusy();
          })
          .catch(function () {
            showBusy();
          });
      })
      .catch(function () {
        // Config unreadable: fail safe to the busy message + written greeter.
        showBusy();
      });
  }

  function init() {
    var roots = document.querySelectorAll("[data-greeter]");
    for (var i = 0; i < roots.length; i++) {
      try {
        initGreeter(roots[i]);
      } catch (e) {
        // One broken greeter must never break the page around it.
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
