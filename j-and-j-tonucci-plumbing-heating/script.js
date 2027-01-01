(function () {
  "use strict";

  // Request form: demo only. Nothing is sent or stored.
  var form = document.getElementById("request-form");
  var result = document.getElementById("form-result");
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    form.reset();
    result.hidden = false;
    result.focus();
  });

  // Chat mockup: reveals the scripted messages already in the page.
  var launcher = document.getElementById("chat-launcher");
  var panel = document.getElementById("chat-panel");
  var closeButton = document.getElementById("chat-close");
  var log = document.getElementById("chat-log");
  var messages = Array.prototype.slice.call(log.querySelectorAll(".msg"));
  var instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timer = null;

  function reveal(index) {
    if (index >= messages.length) return;
    messages[index].hidden = false;
    log.scrollTop = log.scrollHeight;
    if (instant) reveal(index + 1);
    else timer = setTimeout(function () { reveal(index + 1); }, 1400);
  }

  function openChat() {
    messages.forEach(function (message) { message.hidden = true; });
    panel.hidden = false;
    launcher.hidden = true;
    launcher.setAttribute("aria-expanded", "true");
    closeButton.focus();
    reveal(0);
  }

  function closeChat() {
    clearTimeout(timer);
    panel.hidden = true;
    launcher.hidden = false;
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus();
  }

  launcher.addEventListener("click", openChat);
  closeButton.addEventListener("click", closeChat);
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !panel.hidden) closeChat();
  });
})();
