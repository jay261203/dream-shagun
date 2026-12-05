/* Shared motion engine of the wedding templates (template-src/base.effects.js). It is trusted code of ours, served from our own
   origin; templates only mark elements with data attributes and style the states. It runs the cover's opening, a skip, the
   remembered opening for returning guests, section reveal, SVG line drawing, gentle parallax, photo reveal, floating petals,
   confetti, the countdown and the music button. Everything is optional: without this file the cover's link still jumps to
   the details and nothing is hidden. No outside server is called.

   The page tells it what to do through attributes on <body>: data-opening ("none" when the host turned the opening off),
   data-effect (petals, confetti, none) and data-intensity (soft, full). Missing attributes mean "run the standard opening". */
(function () {
  "use strict";
  var doc = document;
  var body = doc.body;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var framed = window.self !== window.top;      // our own preview frames: the opening always plays, nothing is remembered
  var openingOff = body.getAttribute("data-opening") === "none";
  var effect = body.getAttribute("data-effect") || "none";
  var soft = body.getAttribute("data-intensity") === "soft";
  var hasIO = "IntersectionObserver" in window;
  var cover = doc.querySelector("[data-cover]");
  var KEY = "gb-opened:" + (body.getAttribute("data-wedding") || "");

  var remembered = function () {
    if (framed) return false;
    try { return window.localStorage.getItem(KEY) === "1"; } catch (e) { return false; }
  };
  var remember = function () {
    if (framed) return;
    try { window.localStorage.setItem(KEY, "1"); } catch (e) { /* storage may be blocked; the opening just plays again */ }
  };
  var pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };

  // ---- Confetti: a short burst, never a loop. Pieces fall once with the Web Animations API and are removed.
  var confetti = function () {
    if (reduce || !body.animate) return;
    var box = doc.createElement("div");
    box.className = "fx-confetti";
    box.setAttribute("aria-hidden", "true");
    var colours = ["var(--color-primary)", "var(--color-accent)", "var(--color-primary-dark)", "var(--color-line)"];
    var count = soft ? 22 : 54;
    for (var i = 0; i < count; i++) {
      var piece = doc.createElement("span");
      piece.style.left = Math.round(Math.random() * 100) + "%";
      piece.style.background = pick(colours);
      piece.style.width = 6 + Math.round(Math.random() * 6) + "px";
      piece.style.height = 8 + Math.round(Math.random() * 8) + "px";
      box.appendChild(piece);
      piece.animate(
        [
          { transform: "translate3d(0,-20px,0) rotate(0deg)", opacity: 1 },
          { transform: "translate3d(" + Math.round(Math.random() * 120 - 60) + "px," + (window.innerHeight * (0.55 + Math.random() * 0.45)) + "px,0) rotate(" + Math.round(Math.random() * 720 - 360) + "deg)", opacity: 0 },
        ],
        { duration: 1500 + Math.random() * 1400, delay: Math.random() * 300, easing: "cubic-bezier(.2,.6,.3,1)", fill: "forwards" }
      );
    }
    body.appendChild(box);
    window.setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 3600);
  };

  // ---- Floating petals: a few, only in the cover's inside panel, only while the cover is on screen, and only once the opening has
  // finished, so the opening itself carries no extra work and a phone keeps its frame rate. They fade in as the cover settles.
  var inside = cover && cover.querySelector(".cover__inside");
  var petalsMade = false;
  var makePetals = function () {
    if (petalsMade || effect !== "petals" || !inside || reduce) return;
    petalsMade = true;
    var layer = doc.createElement("div");
    layer.className = "fx-petals";
    layer.setAttribute("aria-hidden", "true");
    for (var i = 0; i < (soft ? 6 : 14); i++) {
      var petal = doc.createElement("span");
      petal.className = "fx-petal fx-petal--" + (i % 3);
      petal.style.left = Math.round(Math.random() * 96) + "%";
      petal.style.animationDuration = 9 + Math.random() * 8 + "s";
      petal.style.animationDelay = -Math.random() * 14 + "s";
      petal.style.setProperty("--drift", Math.round(Math.random() * 90 - 45) + "px");
      layer.appendChild(petal);
    }
    inside.appendChild(layer);
    if (hasIO) {
      new IntersectionObserver(function (entries) {
        layer.setAttribute("data-paused", entries[0].isIntersecting ? "0" : "1");
      }).observe(cover);
    }
  };

  // ---- The opening. The template's CSS draws every state; this only moves between them.
  // is-opening starts the transitions, is-open (after data-opening-ms) hides the front, no-motion makes it instant.
  var celebrate = function () {
    if (effect === "confetti") confetti();
  };
  var afterOpen = function () {
    remember();
    makePetals();
    var inside = cover && cover.querySelector(".cover__inside");
    if (inside) {
      inside.setAttribute("tabindex", "-1");
      try { inside.focus({ preventScroll: true }); } catch (e) { /* older browsers */ }
    }
  };
  if (cover) {
    var started = false;
    var openNow = function () {
      cover.classList.add("no-motion", "is-opening", "is-open");
      started = true;
    };
    if (openingOff || reduce || remembered()) {
      openNow();
      makePetals();
    } else {
      var duration = parseInt(cover.getAttribute("data-opening-ms") || "1700", 10);
      var start = function (event) {
        if (event) event.preventDefault();
        if (started) return;
        started = true;
        cover.classList.add("is-opening");
        window.setTimeout(function () { cover.classList.add("is-open"); afterOpen(); celebrate(); }, duration);
      };
      Array.prototype.forEach.call(cover.querySelectorAll("[data-open]"), function (el) { el.addEventListener("click", start); });
      var skip = function (event) {
        if (event) event.preventDefault();
        if (started && cover.classList.contains("is-open")) return;
        openNow();
        afterOpen();
      };
      Array.prototype.forEach.call(cover.querySelectorAll("[data-skip]"), function (el) { el.addEventListener("click", skip); });
      doc.addEventListener("keydown", function (event) { if (event.key === "Escape" && !cover.classList.contains("is-open")) skip(); });
    }
  }
  // "Watch the opening again": forget that this guest opened it and start from the cover.
  Array.prototype.forEach.call(doc.querySelectorAll("[data-replay]"), function (el) {
    if (openingOff || reduce) return;           // nothing to replay
    el.hidden = false;
    el.addEventListener("click", function () {
      try { window.localStorage.removeItem(KEY); } catch (e) { /* nothing stored */ }
      window.scrollTo(0, 0);
      window.location.reload();
    });
  });

  // ---- Nothing keeps animating once the cover has scrolled away: the cover gets data-offscreen="1" and the CSS pauses its animations.
  if (cover && hasIO) {
    new IntersectionObserver(function (entries) {
      cover.setAttribute("data-offscreen", entries[0].isIntersecting ? "0" : "1");
    }).observe(cover);
  }

  // ---- Scroll reveal, photo reveal and SVG line drawing: all start when the element scrolls into view.
  var draw = [];
  if (!reduce && hasIO) {
    Array.prototype.forEach.call(doc.querySelectorAll("[data-draw]"), function (el) {
      if (!el.getTotalLength) return;
      var length = Math.ceil(el.getTotalLength());
      if (!length) return;
      el.style.strokeDasharray = String(length);
      el.style.strokeDashoffset = String(length);
      el.setAttribute("data-draw-length", String(length));
      draw.push(el);
    });
  }
  var reveal = doc.querySelectorAll("[data-reveal], [data-photo-reveal]");
  if ((reveal.length || draw.length) && !reduce && hasIO) {
    doc.documentElement.classList.add("js-reveal");
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        seen.unobserve(el);
        if (el.hasAttribute("data-draw-length")) {
          var length = parseInt(el.getAttribute("data-draw-length"), 10);
          if (el.animate) {
            el.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], { duration: 1600, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" });
          } else {
            el.style.strokeDashoffset = "0";
          }
        } else {
          el.classList.add("is-visible");
        }
      });
    }, { threshold: 0.15 });
    Array.prototype.forEach.call(reveal, function (el) { seen.observe(el); });
    draw.forEach(function (el) { seen.observe(el); });
  }

  // ---- Gentle parallax: elements marked data-parallax="0.1" drift a little against the scroll, only on full intensity.
  var movers = Array.prototype.slice.call(doc.querySelectorAll("[data-parallax]"));
  if (movers.length && !reduce && !soft && hasIO) {
    var visible = new Set();
    var ticking = false;
    var move = function () {
      ticking = false;
      var mid = window.innerHeight / 2;
      visible.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        var speed = parseFloat(el.getAttribute("data-parallax")) || 0.08;
        el.style.transform = "translate3d(0," + Math.round((mid - (rect.top + rect.height / 2)) * speed) + "px,0)";
      });
    };
    var watcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) visible.add(entry.target); else visible.delete(entry.target); });
      move();
    });
    movers.forEach(function (el) { watcher.observe(el); });
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; window.requestAnimationFrame(move); } }, { passive: true });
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


  // ---- A reply sent: confetti once, when the host chose it and the guest has pressed send. The reply script is not touched:
  // this watches the reply slot, and only counts a "done" card that appears after the guest's own send (a preview shows one
  // at load, and a returning guest sees their earlier reply, neither of which is a celebration).
  var rsvpSlot = doc.querySelector('[data-slot="rsvp"]');
  if (rsvpSlot && effect === "confetti" && "MutationObserver" in window) {
    var sent = false;
    var celebrated = false;
    var armed = function () { sent = true; };
    rsvpSlot.addEventListener("click", function (event) { if (event.target.closest && event.target.closest(".rsvp__send")) armed(); }, true);
    rsvpSlot.addEventListener("submit", armed, true);
    new MutationObserver(function () {
      if (sent && !celebrated && rsvpSlot.querySelector(".rsvp--done")) { celebrated = true; confetti(); }
    }).observe(rsvpSlot, { childList: true, subtree: true });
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
