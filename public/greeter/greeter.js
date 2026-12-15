/* Website greeter (Mira) — page-side loader and state machine.
 *
 * Design rules (from the approved resilience plan):
 * - The written greeter is plain HTML in the page; this script only drives
 *   the live panel. If anything here fails, the page is exactly as it was.
 * - Before a Start button is offered, a pre-check asks the token service
 *   whether a conversation can start (allowance left, nobody else talking).
 *   If the check fails, the visitor sees the busy message straight away.
 * - Human check + introductions: once the pre-check passes, the panel runs
 *   a Cloudflare Turnstile check (sitekey in /greeter-config.json), then
 *   asks the visitor's first name and an optional follow-up email. Start
 *   is offered only when the check has passed, a first name is present
 *   and the email is empty or well-formed. The check token, name and
 *   email travel with the mint request; the token service verifies the
 *   token server-side before minting, adds the name to that session's
 *   prompt, and stores name/email on the transcript record. Check tokens
 *   are single-use: after any mint attempt (and after each conversation)
 *   the widget is reset, so a fresh check precedes every start. If the
 *   Turnstile script cannot load, or the check errors or expires, the
 *   panel falls back to the busy message — never a broken control.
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
  var LIVE_BUNDLE_URL = "/greeter/greeter-live.js?v=20261207-ts1";
  var TURNSTILE_API_URL =
    "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  var PRE_CHECK_TIMEOUT_MS = 6000;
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

    // --- Pre-start gate: Turnstile check, then name (+ optional email) ---
    var turnstileToken = null;
    var turnstileWidgetId = null;
    // Snapshots taken at Start, so the transcript records exactly the
    // details the conversation was minted with.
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

    // Empty is fine (the field is optional); a non-empty value must be
    // shaped like an email address. Keeps the inline note in step.
    function emailOk() {
      if (!emailInput) return true;
      var v = emailInput.value.trim();
      if (!v) {
        setEmailNote(false);
        return true;
      }
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      setEmailNote(!ok);
      return ok;
    }

    function gateReady() {
      return (
        !!turnstileToken &&
        !!sanitizeName(nameInput ? nameInput.value : "") &&
        emailOk()
      );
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
                  "Thanks — that's the human check done. Now, who is Mira talking to? Your first name is enough."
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

    // Check tokens are single-use: once a mint has been attempted (or a
    // conversation has ended), the widget resets and the fields hide
    // until a fresh check passes. Typed values stay in the inputs.
    function resetTurnstile() {
      turnstileToken = null;
      if (turnstileWidgetId !== null && window.turnstile) {
        try {
          window.turnstile.reset(turnstileWidgetId);
        } catch (e) {}
      }
      if (fieldsEl) fieldsEl.hidden = true;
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
            ? "Add your first name and Mira can start."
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

    function showReady(label) {
      state = "ready";
      busy.hidden = true;
      endBtn.hidden = true;
      startBtn.hidden = false;
      startBtn.disabled = false;
      startBtn.textContent = label || "Start conversation";
      setStatus(
        startAttempted
          ? "Ready when you are."
          : "Ready when you are. Mira speaks first, then it's over to you."
      );
      if (barStartWanted) {
        // The visitor tapped "Talk to Mira" while the pre-check was still
        // running; now that a start can work, honour the tap.
        barStartWanted = false;
        setTimeout(function () {
          if (state === "ready") start();
        }, 600);
      }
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
        return null; // busy path (403 = the human check was refused)
      }
      if (statusCode === 400) {
        return "That email address doesn't look right. Check it, clear it, or leave it empty — then start again.";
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
      // Gate guard: with a sitekey configured, no start without a fresh
      // passed check (tokens are single-use and reset after each try).
      // Route the visitor back to the check rather than minting blind.
      if (config && config.turnstileSiteKey && !turnstileToken) {
        beginGate();
        if (state === "verify") {
          setStatus(
            "The quick human check needs doing before Mira can start — it only takes a moment."
          );
        }
        return;
      }
      visitorNameValue = sanitizeName(nameInput ? nameInput.value : "");
      visitorEmailValue = emailInput ? emailInput.value.trim() : "";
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
          // The mint attempt spent the check token — except a 400,
          // which the token service answers before verifying, so the
          // passed check survives for the corrected retry.
          if (!(err && err.status === 400)) resetTurnstile();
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

    startBtn.addEventListener("click", start);
    endBtn.addEventListener("click", end);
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
