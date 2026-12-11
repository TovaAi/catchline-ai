/* Catchline AI: Try it page. A live call with our ElevenLabs agent, right in the page.
   The agent ID is a public ID, not a secret key. Never put an ElevenLabs API key in this file. */
var ELEVENLABS_AGENT_ID = "agent_5601m9k3akw5e4xsdqzmnnkvwp8j";

(function () {
  "use strict";
  var panel = document.getElementById("call-panel");
  var orb = document.getElementById("call-orb");
  var statusEl = document.getElementById("call-status");
  var sub = document.getElementById("call-sub");
  var btn = document.getElementById("call-btn");
  var errorEl = document.getElementById("call-error");
  var log = document.getElementById("call-log");
  var typeForm = document.getElementById("call-type");
  var typeBox = document.getElementById("call-text");
  var lib = window.ElevenLabsClient;
  var convo = null, busy = false, raf = 0, live = false, timer = 0, heard = false;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setStatus(main, small) { statusEl.textContent = main; sub.textContent = small; }
  function showError(text) { errorEl.textContent = text; errorEl.hidden = !text; }

  function add(who, text) {
    if (!text) return;
    log.hidden = false;
    var p = document.createElement("p");
    p.className = "call-line" + (who === "me" ? " call-line--me" : "");
    var b = document.createElement("b");
    b.textContent = who === "me" ? "You" : "Catchline";
    p.appendChild(b);
    p.appendChild(document.createTextNode(text));
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
  }

  function pulse() {
    if (!convo) return;
    Promise.all([convo.getOutputVolume(), convo.getInputVolume()]).then(function (v) {
      var level = Math.max(v[0] || 0, (v[1] || 0) * 0.6);
      orb.style.transform = "scale(" + (1 + Math.min(level, 1) * 0.18).toFixed(3) + ")";
    }).catch(function () {});
    raf = requestAnimationFrame(pulse);
  }

  function ended(details) {
    var failed = !heard;   /* the agent always greets first, so no words means it never really connected */
    convo = null;
    live = false;
    busy = false;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    orb.style.transform = "";
    panel.setAttribute("data-state", "idle");
    btn.textContent = "Start call";
    btn.classList.remove("call-btn--end");
    btn.disabled = false;
    typeForm.hidden = true;
    if (failed) {
      setStatus("Ready to call", "Press the button and allow your microphone.");
      showError("The call didn't connect. Try again in a minute.");
    } else {
      setStatus("Call ended", "Press the button to call again.");
    }
  }

  function start() {
    busy = true;
    btn.disabled = true;
    showError("");
    heard = false;
    log.textContent = "";
    log.hidden = true;
    setStatus("Connecting…", "Allow your microphone if your browser asks.");
    timer = setTimeout(function () {
      if (live) return;
      if (convo) convo.endSession(); else location.reload();
    }, 25000);
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      stream.getTracks().forEach(function (t) { t.stop(); });
      return lib.Conversation.startSession({
        agentId: ELEVENLABS_AGENT_ID,
        connectionType: "websocket",   /* the website-only rule needs this; the other type got dropped */
        onConnect: function () {
          live = true;
          clearTimeout(timer);
          panel.setAttribute("data-state", "live");
          btn.textContent = "End call";
          btn.classList.add("call-btn--end");
          btn.disabled = false;
          typeForm.hidden = false;
          setStatus("Connected", "Go ahead and talk. You can also type below.");
        },
        onDisconnect: ended,
        onModeChange: function (m) {
          if (!convo) return;
          if (m.mode === "speaking") setStatus("Catchline is talking", "You can cut in anytime.");
          else setStatus("Listening", "Go ahead and talk.");
        },
        onMessage: function (m) { heard = true; add(m.source === "user" ? "me" : "ai", m.message); },
        onError: function () { showError("Something went wrong with the call. Try again in a minute."); }
      });
    }).then(function (c) {
      convo = c;
      busy = false;
      if (c.isOpen && !c.isOpen()) { live = false; ended(); return; }
      if (!still) pulse();
    }).catch(function (err) {
      ended();
      var denied = err && (err.name === "NotAllowedError" || err.name === "SecurityError" || err.name === "NotFoundError");
      showError(denied
        ? "We couldn't use your microphone. Allow it in your browser settings, or open this page in Safari or Chrome."
        : "The call didn't connect. Try again in a minute.");
    });
  }

  btn.addEventListener("click", function () {
    if (busy) return;
    if (convo) { btn.disabled = true; convo.endSession(); }
    else start();
  });

  typeForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = typeBox.value.trim();
    if (!text || !convo) return;
    add("me", text);
    convo.sendUserMessage(text);
    typeBox.value = "";
  });

  window.addEventListener("pagehide", function () { if (convo) convo.endSession(); });

  if (!lib || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setStatus("Calls aren't working here", "Try opening this page in Safari or Chrome.");
    return;
  }
  btn.disabled = false;
})();
