/* Catchline AI: Try it page. A live call with our ElevenLabs agent, made to look like a normal phone call.
   The agent ID is a public ID, not a secret key. Never put an ElevenLabs API key in this file. */
var ELEVENLABS_AGENT_ID = "agent_5601m9k3akw5e4xsdqzmnnkvwp8j";

(function () {
  "use strict";
  var phone = document.getElementById("call-panel");
  var avatar = document.getElementById("call-orb");
  var timeEl = document.getElementById("call-time");
  var statusEl = document.getElementById("call-status");
  var sub = document.getElementById("call-sub");
  var btn = document.getElementById("call-btn");
  var errorEl = document.getElementById("call-error");
  var log = document.getElementById("call-log");
  var typeForm = document.getElementById("call-type");
  var typeBox = document.getElementById("call-text");
  var keyMute = document.getElementById("key-mute");
  var keyType = document.getElementById("key-type");
  var keyCc = document.getElementById("key-cc");
  var lib = window.ElevenLabsClient;
  var convo = null, busy = false, raf = 0, live = false, timer = 0, heard = false;
  var clock = 0, started = 0, muted = false;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* shown: the small line under the name. said: what a screen reader hears. hint: the line under the phone. */
  function setStatus(shown, said, hint) {
    timeEl.textContent = shown;
    statusEl.textContent = said;
    if (hint !== undefined) sub.textContent = hint;
  }
  function showError(text) { errorEl.textContent = text; errorEl.hidden = !text; }
  function press(key, on) { key.setAttribute("aria-pressed", on ? "true" : "false"); }

  function add(who, text) {
    if (!text) return;
    var empty = log.querySelector(".phone-captions-empty");
    if (empty) empty.remove();
    var p = document.createElement("p");
    p.className = "call-line" + (who === "me" ? " call-line--me" : "");
    var b = document.createElement("b");
    b.textContent = who === "me" ? "You" : "Brightside";
    p.appendChild(b);
    p.appendChild(document.createTextNode(text));
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
  }

  function tick() {
    var s = Math.floor((Date.now() - started) / 1000);
    timeEl.textContent = Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
  }

  function pulse() {
    if (!convo) return;
    Promise.all([convo.getOutputVolume(), convo.getInputVolume()]).then(function (v) {
      var level = Math.max(v[0] || 0, muted ? 0 : (v[1] || 0) * 0.6);
      avatar.style.transform = "scale(" + (1 + Math.min(level, 1) * 0.14).toFixed(3) + ")";
    }).catch(function () {});
    raf = requestAnimationFrame(pulse);
  }

  function ended() {
    var failed = !heard;   /* the agent always greets first, so no words means it never really connected */
    convo = null;
    live = false;
    busy = false;
    muted = false;
    clearTimeout(timer);
    clearInterval(clock);
    cancelAnimationFrame(raf);
    avatar.style.transform = "";
    phone.setAttribute("data-state", "idle");
    btn.setAttribute("aria-label", "Start call");
    btn.disabled = false;
    keyMute.disabled = true; press(keyMute, false);
    keyType.disabled = true; press(keyType, false);
    typeForm.hidden = true;
    if (failed) {
      setStatus("Tap the green button to call", "Ready to call", "Your browser will ask to use your microphone.");
      showError("The call didn't connect. Try again in a minute.");
    } else {
      setStatus("Call ended", "Call ended", "Tap the green button to call again.");
    }
  }

  function start() {
    busy = true;
    btn.disabled = true;
    showError("");
    heard = false;
    log.innerHTML = '<p class="phone-captions-empty">Captions will show here.</p>';
    phone.setAttribute("data-state", "connecting");
    setStatus("calling…", "Calling", "Allow your microphone if your browser asks.");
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
          phone.setAttribute("data-state", "live");
          btn.setAttribute("aria-label", "End call");
          btn.disabled = false;
          keyMute.disabled = false;
          keyType.disabled = false;
          started = Date.now();
          tick();
          clock = setInterval(tick, 1000);
          statusEl.textContent = "Connected";
          sub.textContent = "Go ahead and talk, just like a normal call.";
        },
        onDisconnect: ended,
        onModeChange: function (m) {
          if (!convo) return;
          statusEl.textContent = m.mode === "speaking" ? "Brightside is talking" : "Listening";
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

  keyMute.addEventListener("click", function () {
    if (!convo) return;
    muted = !muted;
    try { convo.setMicMuted(muted); } catch (e) { muted = false; }
    press(keyMute, muted);
    statusEl.textContent = muted ? "Muted" : "Unmuted";
  });

  keyType.addEventListener("click", function () {
    var open = typeForm.hidden;
    typeForm.hidden = !open;
    press(keyType, open);
    if (open) typeBox.focus();
  });

  keyCc.addEventListener("click", function () {
    var open = log.hidden;
    log.hidden = !open;
    press(keyCc, open);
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
    setStatus("Calls aren't working here", "Calls aren't working here", "Try opening this page in Safari or Chrome.");
    return;
  }
  btn.disabled = false;
})();
