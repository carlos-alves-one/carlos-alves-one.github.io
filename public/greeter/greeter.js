/* Website greeter (Mira) — page-side loader and state machine.
 *
 * Design rules (from the approved resilience plan):
 * - The written greeter is plain HTML in the page; this script only drives
 *   the live panel. If anything here fails, the page is exactly as it was.
 * - Before a Start button is offered, a pre-check asks the token service
 *   whether a conversation can start (allowance left, nobody else talking).
 *   If the check fails, the visitor sees the busy message straight away.
 * - Click-to-start only. Nothing autoplays, nothing auto-retries: retries
 *   would burn the day's small beta allowance.
 * - The browser never holds the Nuance API key. A separate token service
 *   (config.mintBaseUrl) keeps the key server-side and hands this page a
 *   short-lived, one-conversation token. The heavy calling library
 *   (/greeter/greeter-live.js) is loaded only after a visitor clicks Start.
 * - Kill switch: /greeter-config.json "enabled": false hides the live
 *   panel on every page; the written greeter stays.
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
  var LIVE_BUNDLE_URL = "/greeter/greeter-live.js?v=20261206-tr1";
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
      var payload = JSON.stringify({
        id: conversationId,
        sector: sector,
        page: window.location.pathname,
        startedAt: conversationStartedAt,
        endedAt: Date.now(),
        lines: transcriptLines,
      });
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

    function setStatus(text) {
      status.textContent = text || "";
    }

    function showBusy() {
      state = "busy";
      busy.hidden = false;
      startBtn.hidden = true;
      endBtn.hidden = true;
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
      if (statusCode === 429 || statusCode === 503) return null; // busy path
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
          // Kill switch: live panel off, written greeter stays. The
          // choice bar is never revealed, so no dead "Talk" route.
          livePanel.hidden = true;
          state = "disabled";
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
            if (data && data.available === true) showReady();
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
