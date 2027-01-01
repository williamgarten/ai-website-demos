(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var all = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };
  var config = JSON.parse($("site-config").textContent);
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = window.matchMedia("(max-width: 767px)");
  var money = function (n) { return "$" + n.toLocaleString("en-US"); };

  // ---- Scroll reveal ----
  var reveals = all(".reveal");
  if (calm || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var watcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("in"); watcher.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { watcher.observe(el); });
  }

  // ---- Brand marquee pause button ----
  var toggle = $("mq-toggle");
  toggle.addEventListener("click", function () {
    var paused = $("marquee").classList.toggle("paused");
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.querySelector("span").textContent = paused ? "Play" : "Pause";
  });

  // ---- AI Dispatch ----
  var ask = $("dispatch-form");
  var round5 = function (n) { return Math.round(n / 5) * 5; };

  function nextSlot(urgent) {
    var now = new Date();
    var hour = now.getHours();
    if (urgent && !config.slow) {
      if (hour < 11) return "Today, 1–3 PM";
      if (hour < 14) return "Today, 4–6 PM";
      return "Tomorrow, 8–10 AM";
    }
    if (!config.slow) return "Tomorrow, 10 AM–12 PM";
    var day = new Date(now);
    day.setDate(day.getDate() + (urgent ? 2 : 6));
    if (day.getDay() === 0) day.setDate(day.getDate() + 1);
    return day.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }) + ", 9 AM";
  }

  function estimate(issue, urgent, factor) {
    var scale = factor ? config.factor : 1;
    var extra = urgent ? config.urgent : 0;
    return money(round5(issue.low * scale) + extra) + "–" + money(round5(issue.high * scale) + extra);
  }

  function refreshQuote() {
    var issue = config.issues[Number(ask.elements.issue.value)];
    var urgent = ask.elements.urgent.checked;
    $("q-issue").textContent = issue.label.toLowerCase().replace(/\b(ac|ev)\b/g, function (m) { return m.toUpperCase(); });
    $("q-price").textContent = estimate(issue, urgent, ask.elements.factor.checked);
    $("q-slot").textContent = nextSlot(urgent);
  }
  ask.addEventListener("change", refreshQuote);
  ask.addEventListener("submit", function (event) { event.preventDefault(); });
  refreshQuote();

  // ---- Demo forms: nothing is sent or stored ----
  var lockForm = $("lock-form");
  var lockOpen = $("lock-open");
  function showDone(hide, done) {
    hide.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    done.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }
  lockOpen.addEventListener("click", function () {
    lockForm.hidden = false;
    lockOpen.hidden = true;
    lockOpen.setAttribute("aria-expanded", "true");
    $("l-name").focus();
  });
  lockForm.addEventListener("submit", function (event) {
    event.preventDefault();
    lockForm.reset();
    showDone($("lock-area"), document.querySelector(".quote .done"));
  });
  $("lock-again").addEventListener("click", function () {
    document.querySelector(".quote .done").hidden = true;
    $("lock-area").hidden = false;
    lockForm.hidden = true;
    lockOpen.hidden = false;
    lockOpen.setAttribute("aria-expanded", "false");
    lockOpen.focus();
  });
  var request = $("request-form");
  request.addEventListener("submit", function (event) {
    event.preventDefault();
    request.reset();
    showDone(request, document.querySelector(".form-card .done"));
  });
  all("[data-service]").forEach(function (link) {
    link.addEventListener("click", function () { $("f-need").value = link.getAttribute("data-service"); });
  });

  // ---- VIP plan billing toggle ----
  var bills = all("[data-bill]");
  bills.forEach(function (button) {
    button.addEventListener("click", function () {
      var yearly = button.getAttribute("data-bill") === "yr";
      bills.forEach(function (b) { b.setAttribute("aria-pressed", String(b === button)); });
      var amount = money(yearly ? config.yr : config.mo);
      $("plan-amount").textContent = amount;
      $("plan-per").textContent = yearly ? "/yr" : "/mo";
      $("plan-save").textContent = yearly ? "Two months free compared with monthly" : "Or " + money(config.yr) + "/yr, two months free";
      $("plan-cell").textContent = amount + (yearly ? "/yr" : "/mo");
    });
  });

  // ---- Chat ----
  var chat = $("chat");
  var log = $("chat-log");
  var opener = null;

  function openChat(event) {
    if (chat.open) return;
    opener = event.currentTarget;
    if (phone.matches) chat.showModal(); else chat.show();
    document.body.classList.add("chatting");
    (phone.matches ? $("chat-close") : $("chat-input")).focus();
  }
  all("[data-chat]").forEach(function (button) { button.addEventListener("click", openChat); });
  $("chat-close").addEventListener("click", function () { chat.close(); });
  chat.addEventListener("click", function (event) { if (event.target === chat) chat.close(); });
  chat.addEventListener("close", function () {
    document.body.classList.remove("chatting");
    if (opener) opener.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && chat.open) chat.close();
  });
  // A drawer opened on a phone must not stay modal after the screen gets wider, or the reverse.
  phone.addEventListener("change", function () { if (chat.open) chat.close(); });

  function say(who, text) {
    var bubble = document.createElement("p");
    bubble.className = "msg " + who;
    bubble.textContent = text;
    log.appendChild(bubble);
    log.scrollTop = log.scrollHeight;
  }

  function offer(issueIndex) {
    var row = document.createElement("div");
    row.className = "msg-actions";
    var go = document.createElement("button");
    go.type = "button";
    go.textContent = "Open AI Dispatch";
    go.addEventListener("click", function () {
      if (issueIndex > -1) {
        all('input[name="issue"]', ask)[issueIndex].checked = true;
        refreshQuote();
      }
      opener = null;
      chat.close();
      $("dispatch").scrollIntoView({ behavior: calm ? "auto" : "smooth" });
      all('input[name="issue"]', ask)[Math.max(issueIndex, 0)].focus({ preventScroll: true });
    });
    var call = document.createElement("a");
    call.href = "tel:" + config.tel;
    call.textContent = "Call " + config.phone;
    row.appendChild(go);
    row.appendChild(call);
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
  }

  // Every word of three letters or more in an issue label, matched from the start of a word.
  function findIssue(text) {
    var best = -1, score = 0;
    config.issues.forEach(function (issue, index) {
      var words = issue.label.toLowerCase().match(/[a-z]{2,}/g).filter(function (w) {
        return !/^(or|not|what|it|is|the|no|one|need|sure|now|keeps|won|other)$/.test(w);
      });
      var hits = words.filter(function (w) {
        return new RegExp("\\b" + (w.length > 4 ? w.replace(/(ing|s|y|e)$/, "") : w + "\\b")).test(text);
      }).length;
      if (hits > score) { score = hits; best = index; }
    });
    return best;
  }

  function answer(raw) {
    var text = raw.toLowerCase().replace(/’/g, "'");
    var index = findIssue(text);
    var issue = config.issues[index];
    if (config.safety && new RegExp(config.safety[0]).test(text)) return [config.safety[1], index];
    if (issue) {
      return ["Sample ballpark for “" + issue.label + "”: " + estimate(issue, false, false) +
        ". Sample pricing — demo. Run it through AI Dispatch to fine-tune it, or call for a real number.", index];
    }
    if (/emergenc|urgent|asap|right now|tonight/.test(text)) return ["For anything urgent, calling is fastest. The number is " + config.phone + ".", -1];
    if (/price|cost|quote|ballpark|estimate|much|charge/.test(text)) return ["Tell me the problem in a few words, or open AI Dispatch for a sample range in about ten seconds.", -1];
    if (/plan|vip|member|month/.test(text)) return [config.plan + " is a sample plan at " + money(config.mo) + "/mo or " + money(config.yr) + "/yr. Sample pricing — demo.", -1];
    if (/hour|open|close|weekend|sunday|saturday|available|slot|when/.test(text)) return ["AI Dispatch shows a sample slot. For real availability, call " + config.phone + ".", -1];
    if (/where|area|town|serve|travel|come to/.test(text)) return [config.area + " Call to check your address.", -1];
    if (/service|offer|what do you|can you|do you do/.test(text)) return ["The listed services are: " + config.services.join("; ") + ".", -1];
    if (/review|rating|star/.test(text)) return [config.reviews, -1];
    if (/person|human|talk|call|phone|number/.test(text)) return ["Call " + config.phone + " to talk to a person.", -1];
    if (/^(hi|hey|hello|thanks|thank you)\b/.test(text)) return ["Happy to help. What’s going on?", -1];
    return ["This demo runs on scripted answers, so I can’t cover that one. AI Dispatch or a quick call will get you further.", -1];
  }

  function send(text) {
    say("me", text);
    var reply = answer(text);
    setTimeout(function () { say("bot", reply[0]); offer(reply[1]); }, calm ? 0 : 450);
  }
  all("#chips button").forEach(function (chip) {
    chip.addEventListener("click", function () { send(chip.textContent.trim()); });
  });
  $("chat-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var input = $("chat-input");
    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    send(text);
  });

  // ---- Keep the desktop chat bubble off every form control ----
  // Watches only the corner the bubble sits in, and tucks it away while a control is there.
  var bubble = $("bubble");
  var corner = null;
  function watchCorner() {
    if (corner) corner.disconnect();
    bubble.classList.remove("tucked");
    if (phone.matches || !("IntersectionObserver" in window)) return;
    var size = 112;
    var under = new Set();
    corner = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) under.add(entry.target); else under.delete(entry.target);
      });
      bubble.classList.toggle("tucked", under.size > 0);
    }, { rootMargin: -Math.max(0, window.innerHeight - size) + "px 0px 0px " + -Math.max(0, document.documentElement.clientWidth - size) + "px" });
    all("main form input, main form select, main form textarea, main form button, main form label, #lock-open, .quote, .done, .mq-toggle").forEach(function (el) { corner.observe(el); });
  }
  watchCorner();
  var resizing;
  window.addEventListener("resize", function () { clearTimeout(resizing); resizing = setTimeout(watchCorner, 150); });
})();
