/* Catchline AI: Try It page.
   1) LIVE AI: paste the ElevenLabs agent ID below. It is a public ID, not a secret key.
      Never put an ElevenLabs API key in this file, because anyone can read it.
   2) SAMPLE CALL: a scripted call that works without any AI service. */
var ELEVENLABS_AGENT_ID = "YOUR_AGENT_ID";   // <-- paste the agent ID here (starts with agent_)

(function () {
  "use strict";
  var live = /^agent_[A-Za-z0-9]+$/.test(ELEVENLABS_AGENT_ID);
  if (live) {
    document.getElementById("live-card").hidden = false;
    var w = document.createElement("elevenlabs-convai");
    w.setAttribute("agent-id", ELEVENLABS_AGENT_ID);
    w.setAttribute("action-text", "Call Brightside Family Dental");
    w.setAttribute("start-call-text", "Start call");
    document.body.appendChild(w);
    var s = document.createElement("script");
    s.src = "https://unpkg.com/@elevenlabs/convai-widget-embed";
    s.async = true;
    document.body.appendChild(s);
  }

  var CALLS = {
    book: {
      lines: [
        ["me", "Hi, I need to get my teeth cleaned."],
        ["ai", "Sure, I can help with that. I have Tuesday at 9:30 in the morning or Thursday at 2. Which one works better?"],
        ["me", "Tuesday at 9:30."],
        ["ai", "Great. Can I get your name?"],
        ["me", "It's Dana."],
        ["ai", "Thanks, Dana. You're set for Tuesday at 9:30. We'll text you to confirm. Have a good night!"]
      ],
      text: "Dana called about a cleaning. Booked for Tuesday at 9:30 AM."
    },
    hours: {
      lines: [
        ["me", "What time do you guys open tomorrow?"],
        ["ai", "We open at 8 in the morning and close at 5. Do you want to book a visit?"],
        ["me", "No, that's all I needed."],
        ["ai", "Okay, thanks for calling. Have a good night!"]
      ],
      text: "Someone called to ask about hours. No follow-up needed."
    },
    person: {
      lines: [
        ["me", "Can I just talk to a real person?"],
        ["ai", "Of course. The office is closed right now, so I'll take a message and someone will call you back in the morning. What should I tell them?"],
        ["me", "My crown fell out. My name is Chris."],
        ["ai", "I'm sorry about that, Chris. I'll mark it as urgent and send it to the office right now."]
      ],
      text: "URGENT: Chris called because a crown fell out. Wants a call back from a person."
    }
  };
  var HELLO = "Thanks for calling Brightside Family Dental. I'm an AI assistant, not a person. How can I help?";
  var log = document.getElementById("call-log");
  var picks = document.getElementById("call-picks");
  var sound = document.getElementById("call-sound");
  var again = document.getElementById("call-again");
  var run = 0;

  function add(who, text) {
    var p = document.createElement("p");
    p.className = "call-line call-line--" + who;
    var b = document.createElement("b");
    b.textContent = who === "ai" ? "Catchline" : who === "me" ? "Caller" : "Text to the owner";
    p.appendChild(b);
    p.appendChild(document.createTextNode(text));
    log.appendChild(p);
    log.scrollTop = log.scrollHeight;
  }
  function say(who, text, id) {
    return new Promise(function (done) {
      if (id !== run) return;
      add(who, text);
      var wait = who === "me" ? 1100 : Math.min(3200, 900 + text.length * 22);
      if (who === "ai" && sound.checked && "speechSynthesis" in window) {
        var u = new SpeechSynthesisUtterance(text), over = false;
        var end = function () { if (!over) { over = true; setTimeout(done, 350); } };
        u.lang = "en-US"; u.onend = end; u.onerror = end;
        setTimeout(end, 2500 + text.length * 95);   /* in case the browser never reports the end */
        speechSynthesis.speak(u);
      } else { setTimeout(done, wait); }
    });
  }
  function reset() {
    run++;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    log.textContent = "";
    add("ai", HELLO);
    picks.hidden = false;
    again.hidden = true;
  }
  picks.addEventListener("click", function (e) {
    var key = e.target.getAttribute("data-call");
    if (!key) return;
    var id = ++run, call = CALLS[key];
    picks.hidden = true;
    again.hidden = false;
    call.lines.reduce(function (p, l) {
      return p.then(function () { return say(l[0], l[1], id); });
    }, Promise.resolve()).then(function () { if (id === run) add("sms", call.text); });
  });
  sound.addEventListener("change", function () {
    if (!sound.checked && "speechSynthesis" in window) speechSynthesis.cancel();
  });
  again.addEventListener("click", reset);
  window.addEventListener("pagehide", function () { if ("speechSynthesis" in window) speechSynthesis.cancel(); });
  reset();
})();
