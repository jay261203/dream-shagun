/* Marigold: opening doors, floating petals, scroll reveal and the music button.
   Runs only on our own origin and calls no outside server. Everything is optional: without this file
   the doors stay shut but "Open invitation" still jumps to the details, and nothing is hidden. */
(function () {
  "use strict";
  var doc = document;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cover = doc.querySelector("[data-cover]");
  var open = doc.querySelector("[data-open]");

  // Opening: the doors part, then the inside panel stays until the guest scrolls.
  if (cover && open) {
    open.addEventListener("click", function (event) {
      event.preventDefault();
      if (reduce) {
        cover.classList.add("is-opening", "is-open");
        return;
      }
      cover.classList.add("is-opening");
      window.setTimeout(function () { cover.classList.add("is-open"); }, 1100);
    });
  }

  // Petals on the front of the cover. Skipped for reduced motion.
  var front = doc.querySelector(".cover__front");
  if (front && !reduce) {
    for (var i = 0; i < 9; i++) {
      var petal = doc.createElement("span");
      petal.className = "petal";
      petal.setAttribute("aria-hidden", "true");
      petal.style.left = Math.round(Math.random() * 96) + "%";
      petal.style.animationDuration = 8 + Math.random() * 7 + "s";
      petal.style.animationDelay = -Math.random() * 12 + "s";
      petal.style.setProperty("--drift", Math.round(Math.random() * 80 - 40) + "px");
      front.appendChild(petal);
    }
  }

  // Scroll reveal for headings and cards inside their own sections.
  var items = doc.querySelectorAll("[data-reveal]");
  if (items.length && !reduce && "IntersectionObserver" in window) {
    doc.documentElement.classList.add("js-reveal");
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          seen.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    items.forEach(function (el) { seen.observe(el); });
  }

  // Countdown: days and hours to the first event, counting down until it starts. Written as text, never as markup.
  var slot = doc.querySelector('[data-slot="countdown"]');
  var target = slot ? Date.parse(slot.getAttribute("data-target") || "") : NaN;
  if (slot && !isNaN(target)) {
    var line = doc.createElement("p");
    line.className = "countdown";
    slot.appendChild(line);
    var plural = function (n, word) { return n + " " + word + (n === 1 ? "" : "s"); };
    var tick = function () {
      var left = target - Date.now();
      if (left <= 0) {
        line.textContent = "The celebrations have begun";
        return false;
      }
      var hours = Math.floor(left / 3600000);
      line.textContent = plural(Math.floor(hours / 24), "day") + ", " + plural(hours % 24, "hour") + " to go";
      return true;
    };
    if (tick()) {
      var timer = window.setInterval(function () { if (!tick()) window.clearInterval(timer); }, 60000);
    }
  }

  // Music: it starts by itself and the guest can stop it. Browsers refuse sound until the guest has touched the page, so we
  // try at once and, if the browser says no, start on the guest's first tap or key press (usually "Open invitation").
  // A guest who stops it, with the button or the phone's own controls, is never started again. Previews inside our own
  // pages (the editor, the home page) are framed and stay quiet until their button is pressed.
  var button = doc.querySelector("[data-music-button]");
  var audio = doc.querySelector("[data-music]");
  if (button && audio) {
    var framed = window.self !== window.top;
    var stopped = false;       // the guest stopped it: leave it stopped
    var leaving = false;       // we paused it because the page went to the background
    var showPlaying = function (playing) {
      button.setAttribute("aria-pressed", playing ? "true" : "false");
      button.textContent = playing ? "Pause music" : "Play music";
    };
    // The button follows the audio, whatever stopped it (the button, the phone's media controls, the end of the file).
    audio.addEventListener("play", function () { showPlaying(true); });
    audio.addEventListener("pause", function () {
      showPlaying(false);
      if (!leaving && doc.visibilityState === "visible") stopped = true;
    });

    var gestures = ["pointerup", "click", "keydown", "touchend"];
    var drop = function () { gestures.forEach(function (name) { doc.removeEventListener(name, onGesture, true); }); };
    var start = function () {
      if (stopped || !audio.paused) return;
      var tried = audio.play();
      if (tried && tried.then) tried.then(drop, function () { /* blocked until the guest touches the page */ });
    };
    var onGesture = function (event) {
      if (button.contains(event.target)) return;   // the button decides for itself
      start();
    };

    button.addEventListener("click", function () {
      if (audio.paused) {
        stopped = false;
        audio.play().catch(function () { /* the browser said no; the button stays as it is */ });
      } else {
        audio.pause();
      }
    });

    // Switching tabs, locking the phone or leaving the page stops it; coming back starts it again unless the guest stopped it.
    doc.addEventListener("visibilitychange", function () {
      if (doc.visibilityState === "hidden") {
        leaving = true;
        if (!audio.paused) audio.pause();
        leaving = false;
      } else if (!framed) {
        start();
      }
    });
    window.addEventListener("pagehide", function () { leaving = true; if (!audio.paused) audio.pause(); });

    if (!framed) {
      gestures.forEach(function (name) { doc.addEventListener(name, onGesture, true); });
      start();
    }
  }
})();
