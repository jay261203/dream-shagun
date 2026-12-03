/* The "Share this invitation" button on the guest page.
   On a phone it opens the phone's share sheet (WhatsApp is in it) with a ready message; if the phone has no share sheet it
   opens WhatsApp directly. On a computer it copies the link and says so. The message carries only the names and the link. */
(function () {
  "use strict";
  var doc = document;

  var link = doc.querySelector('link[rel="canonical"]');
  var url = link ? link.href : location.origin + location.pathname;

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var box = doc.createElement("textarea");
      box.value = text;
      box.setAttribute("readonly", "readonly");
      box.setAttribute("aria-hidden", "true");
      box.style.position = "fixed";
      box.style.opacity = "0";
      doc.body.appendChild(box);
      box.select();
      var ok = false;
      try { ok = doc.execCommand("copy"); } catch (e) { ok = false; }
      doc.body.removeChild(box);
      if (ok) resolve(); else reject(new Error("copy failed"));
    });
  }

  // A phone has a touch screen as its main input; a computer's share dialog is rarely what someone wants here.
  function isPhone() {
    return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  }

  Array.prototype.forEach.call(doc.querySelectorAll("[data-share]"), function (button) {
    var names = button.getAttribute("data-share-names") || "";
    var message = "You are invited to the wedding of " + names + ". Open the invitation here: " + url;
    var status = doc.createElement("span");
    status.setAttribute("role", "status");
    status.className = "share__status";
    button.parentNode.appendChild(status);
    var timer = 0;

    function say(text) {
      status.textContent = text;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { status.textContent = ""; }, 3000);
    }

    button.hidden = false;
    button.addEventListener("click", function () {
      if (isPhone() && navigator.share) {
        navigator.share({ title: names, text: message, url: url }).catch(function (error) {
          // Closing the share sheet is not an error.
          if (!error || error.name !== "AbortError") say("Sharing did not work. Copy the link from the address bar instead.");
        });
        return;
      }
      if (isPhone()) {
        window.open("https://wa.me/?text=" + encodeURIComponent(message), "_blank", "noopener");
        return;
      }
      copyText(url).then(function () { say("Link copied"); }, function () { say("Copy the link from the address bar."); });
    });
  });
})();
