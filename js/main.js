/* Catchline AI — site script (vanilla, no dependencies) */
(function () {
  "use strict";

  /* Mobile nav toggle */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  if (header && toggle) {
    toggle.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.classList.contains("nav-open")) {
        header.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  /* Scroll reveal (content stays visible if IntersectionObserver is missing) */
  var revealEls = document.querySelectorAll(".reveal, .bars");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* Fallback demo form (only used while the HubSpot form is not connected) */
  var form = document.getElementById("fallback-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      var firstBad = null;
      form.querySelectorAll("[required]").forEach(function (field) {
        var valid = field.value.trim() !== "" && (!field.checkValidity || field.checkValidity());
        field.setAttribute("aria-invalid", valid ? "false" : "true");
        if (!valid) { ok = false; if (!firstBad) firstBad = field; }
      });
      if (!ok) { firstBad.focus(); return; }

      var name = (form.elements["fullname"].value || "").trim().split(" ")[0];
      var success = document.getElementById("fallback-success");
      var who = document.getElementById("success-name");
      if (who) who.textContent = name ? ", " + name : "";
      form.hidden = true;
      if (success) { success.classList.add("show"); success.focus(); }
    });
    form.addEventListener("input", function (e) {
      if (e.target.getAttribute("aria-invalid") === "true" && e.target.value.trim() !== "") {
        e.target.setAttribute("aria-invalid", "false");
      }
    });
  }
})();
