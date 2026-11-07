/* Mistri — the OneBuildSolution chat assistant (browser side).
 *
 * Off unless `mistri: true` is set in config.js. Talks to the Supabase Edge
 * Function `mistri-chat`; the AI key never reaches the browser.
 *
 * Mistri stands on the page as a full character. Clicking him opens the chat
 * window beside him, and his face and arms follow the conversation.
 */
(function () {
  "use strict";

  var cfg = window.OBS_CONFIG || {};
  if (cfg.mistri !== true || !cfg.supabaseUrl) return;

  var OBS = (window.OBS = window.OBS || {});
  var ENDPOINT = cfg.supabaseUrl.replace(/\/$/, "") + "/functions/v1/mistri-chat";
  var STORE = "obs.mistri";
  var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var DEFAULTS = {
    greeting: "Namaste ji! Main Mistri hoon, OneBuildSolution ka assistant. Construction, interiors ya renovation, kya plan hai? Hinglish ya English, jaise aapko theek lage.",
    tagline: "OneBuildSolution ka AI assistant",
    tip: "Namaste ji! Kuch poochna hai?",
  };

  var STATUS = {
    hello: "Namaste ji! Boliye, kya banwana hai?",
    idle: "Main sun raha hoon ji.",
    listen: "Haan ji, bataiye…",
    think: "Ek minute ji, soch raha hoon…",
    type: "Jawab likh raha hoon…",
    happy: "Ho gaya ji! Team aapko call karegi.",
  };

  var CHIPS = [
    ["Estimate chahiye", "Mujhe apne project ka estimate chahiye"],
    ["Services kya hain?", "Aap kaun kaun si services dete ho?"],
    ["Site visit", "Mujhe free site visit book karni hai"],
    ["Kisi se baat karni hai", "Mujhe kisi insaan se baat karni hai"],
  ];

  function text(key) {
    try {
      var map = JSON.parse(localStorage.getItem("obs.content.v1") || "{}");
      if (map["mistri." + key]) return map["mistri." + key];
    } catch (e) {}
    return DEFAULTS[key];
  }

  function track(name, params) {
    if (OBS.track) OBS.track(name, params);
  }

  /* ---------------------------------------------------------------- avatar */

  // The full character: head, body, legs and boots. Only the upper body floats,
  // so his boots stay planted on the ground.
  function avatar(state) {
    return (
      '<div class="mi-av" data-s="' + state + '" aria-hidden="true"><svg viewBox="56 40 188 326"><ellipse cx="150" cy="361" rx="46" ry="6" fill="#22201C" opacity="0.18"/>' +
      '<rect x="116" y="284" width="30" height="62" rx="9" fill="#22201C"/><rect x="154" y="284" width="30" height="62" rx="9" fill="#22201C"/>' +
      '<rect x="108" y="338" width="42" height="21" rx="9" fill="#A8703F"/><rect x="150" y="338" width="42" height="21" rx="9" fill="#A8703F"/>' +
      '<rect x="108" y="352" width="42" height="7" rx="3.5" fill="#8F5C30"/><rect x="150" y="352" width="42" height="7" rx="3.5" fill="#8F5C30"/>' +
      '<g class="mi-float">' +
      '<line x1="150" y1="76" x2="150" y2="58" stroke="#22201C" stroke-width="4" stroke-linecap="round"/><circle class="mi-pulse" cx="150" cy="52" r="7" fill="#F0B574"/>' +
      '<rect x="88" y="146" width="10" height="28" rx="5" fill="#A8703F"/><rect x="202" y="146" width="10" height="28" rx="5" fill="#A8703F"/>' +
      '<rect x="96" y="116" width="108" height="86" rx="26" fill="#EDEBE6" stroke="#22201C" stroke-width="3"/><rect x="108" y="128" width="84" height="60" rx="18" fill="#22201C"/>' +
      '<g class="mi-eyes-wrap"><g class="mi-eyes"><rect class="mi-blink" x="123" y="146" width="14" height="20" rx="7" fill="#F0B574"/><rect class="mi-blink" x="163" y="146" width="14" height="20" rx="7" fill="#F0B574"/></g>' +
      '<g class="mi-eyes-h" fill="none" stroke="#F0B574" stroke-width="4" stroke-linecap="round"><path d="M122 162Q130 148 138 162"/><path d="M162 162Q170 148 178 162"/></g></g>' +
      '<path class="mi-m-smile" d="M139 177Q150 185 161 177" fill="none" stroke="#F0B574" stroke-width="3" stroke-linecap="round"/>' +
      '<path class="mi-m-flat" d="M141 179H159" fill="none" stroke="#F0B574" stroke-width="3" stroke-linecap="round"/>' +
      '<path class="mi-m-open" d="M137 175Q150 192 163 175Z" fill="#F0B574"/>' +
      '<circle cx="117" cy="176" r="4" fill="#A8703F" opacity="0.7"/><circle cx="183" cy="176" r="4" fill="#A8703F" opacity="0.7"/>' +
      '<path d="M92 112Q92 70 150 70Q208 70 208 112Z" fill="#A8703F"/><path d="M130 71Q150 65 170 71L170 112H130Z" fill="#C48A55"/>' +
      '<path d="M106 100Q108 84 124 78" fill="none" stroke="#E2B07D" stroke-width="3" stroke-linecap="round"/><rect x="82" y="108" width="136" height="11" rx="5.5" fill="#8F5C30"/>' +
      '<rect x="140" y="202" width="20" height="10" fill="#35566E"/><rect x="104" y="212" width="92" height="82" rx="22" fill="#35566E"/>' +
      '<rect x="122" y="230" width="56" height="40" rx="12" fill="#22201C"/><circle cx="146" cy="249" r="9" fill="none" stroke="#EDEBE6" stroke-width="4"/><circle cx="162" cy="258" r="3.5" fill="#A8703F"/>' +
      '<rect x="84" y="226" width="18" height="52" rx="9" fill="#35566E"/><circle cx="93" cy="282" r="11" fill="#EDEBE6" stroke="#22201C" stroke-width="2"/>' +
      '<g class="mi-arm"><rect x="198" y="226" width="18" height="52" rx="9" fill="#35566E"/><circle cx="207" cy="282" r="11" fill="#EDEBE6" stroke="#22201C" stroke-width="2"/></g>' +
      "</g></svg></div>"
    );
  }

  // Small static face: beside each of Mistri's messages, in the header, and as the "show Mistri" button.
  function mini() {
    return (
      '<span class="mi-mini" aria-hidden="true"><svg viewBox="82 66 136 138"><rect x="96" y="116" width="108" height="86" rx="26" fill="#EDEBE6" stroke="#22201C" stroke-width="3"/>' +
      '<rect x="108" y="128" width="84" height="60" rx="18" fill="#22201C"/><rect x="123" y="146" width="14" height="20" rx="7" fill="#F0B574"/><rect x="163" y="146" width="14" height="20" rx="7" fill="#F0B574"/>' +
      '<path d="M139 177Q150 185 161 177" fill="none" stroke="#F0B574" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M92 112Q92 70 150 70Q208 70 208 112Z" fill="#A8703F"/><rect x="82" y="108" width="136" height="11" rx="5.5" fill="#8F5C30"/></svg></span>'
    );
  }

  /* ----------------------------------------------------------------- state */

  var saved = { sid: "", msgs: [] };
  try {
    saved = JSON.parse(sessionStorage.getItem(STORE) || "null") || saved;
  } catch (e) {}

  function persist() {
    try {
      saved.msgs = saved.msgs.slice(-40);
      sessionStorage.setItem(STORE, JSON.stringify(saved));
    } catch (e) {}
  }

  function contactLink(kind) {
    var a = document.querySelector('a[data-site-href="' + kind + '"]');
    return a ? a.getAttribute("href") : "";
  }

  /* -------------------------------------------------------------------- UI */

  var css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = "/static/css/mistri.css";
  document.head.appendChild(css);
  document.body.classList.add("mi-on");

  var root = document.createElement("div");
  root.className = "mi-root";
  root.innerHTML =
    '<div class="mi-char">' +
    '<div class="mi-say" hidden><b>Mistri ji</b><span class="mi-say-text"></span></div>' +
    '<button class="mi-launcher" type="button" aria-label="Chat with Mistri, the OneBuildSolution assistant" aria-expanded="false" aria-controls="mi-panel">' +
    avatar("hello") + '<span class="mi-badge"></span></button>' +
    '<button class="mi-hide" type="button" aria-label="Hide Mistri" title="Hide Mistri"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg></button>' +
    "</div>" +
    '<button class="mi-back" type="button" aria-label="Show Mistri, the chat assistant" hidden>' + mini() + '<span class="mi-badge"></span></button>' +
    '<section class="mi-panel" id="mi-panel" role="dialog" aria-label="Chat with Mistri" hidden>' +
    '<header class="mi-head">' + mini() + '<div class="mi-title"><strong>Mistri<i class="mi-online"></i></strong><span class="mi-tag"></span></div>' +
    '<a class="mi-btn mi-wa" href="#" target="_blank" rel="noopener" aria-label="Talk to a person on WhatsApp" title="Talk to a person"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a8.5 8.5 0 01-12.6 7.4L3 21l1.7-5.2A8.5 8.5 0 1121 12z" stroke-linecap="round" stroke-linejoin="round"/></svg></a>' +
    '<button class="mi-btn mi-close" type="button" aria-label="Close chat"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg></button></header>' +
    '<div class="mi-body" role="log" aria-live="polite"></div>' +
    '<div class="mi-chips"></div>' +
    '<form class="mi-form" autocomplete="off"><input type="text" maxlength="600" placeholder="Apna sawaal likhiye…" aria-label="Your message" />' +
    '<button class="mi-send" type="submit" aria-label="Send"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>' +
    '<p class="mi-foot">AI assistant. Rates are ballpark only. <a href="/privacy">Privacy</a></p></section>';
  document.body.appendChild(root);

  var charEl = root.querySelector(".mi-char");
  var say = root.querySelector(".mi-say");
  var statusEl = root.querySelector(".mi-say-text");
  var hideBtn = root.querySelector(".mi-hide");
  var backBtn = root.querySelector(".mi-back");
  var launcher = root.querySelector(".mi-launcher");
  var charAv = launcher.querySelector(".mi-av");
  var panel = root.querySelector(".mi-panel");
  var body = root.querySelector(".mi-body");
  var chips = root.querySelector(".mi-chips");
  var form = root.querySelector(".mi-form");
  var input = form.querySelector("input");
  var sendBtn = form.querySelector(".mi-send");
  var busy = false;
  var typingEl = null;
  var revealTimer = null;
  var revealDone = null;
  var idleTimer = null;
  var listenTimer = null;
  var waveTimer = null;
  var minimised = false;
  try {
    minimised = sessionStorage.getItem("obs.mistri.min") === "1";
  } catch (e) {}

  root.querySelector(".mi-tag").textContent = text("tagline");
  var wa = root.querySelector(".mi-wa");
  function refreshLinks() {
    wa.setAttribute("href", contactLink("whatsapp") || "#");
  }
  refreshLinks();

  /* ------------------------------------------------- his face and arms */

  function sayShow(on) {
    say.hidden = !on;
  }

  function setState(state, override) {
    charAv.setAttribute("data-s", state);
    statusEl.textContent = override || STATUS[state] || STATUS.idle;
  }

  function settle(delay) {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      setState("idle", "Aur kuch poochna hai ji?");
    }, delay || 2200);
  }

  function nod() {
    charAv.classList.remove("nod");
    void charAv.offsetWidth;
    charAv.classList.add("nod");
  }

  // A short wave while the chat is closed: on arrival, and now and then after.
  function wave(ms, line) {
    if (!panel.hidden || minimised) return;
    setState("hello", line);
    sayShow(!!line);
    clearTimeout(waveTimer);
    waveTimer = setTimeout(function () {
      if (panel.hidden) {
        sayShow(false);
        setState("idle");
      }
    }, ms || 3200);
  }

  /* -------------------------------------------------------------- messages */

  function scroll() {
    body.scrollTop = body.scrollHeight;
  }

  function row(role) {
    var el = document.createElement("div");
    el.className = "mi-row " + (role === "user" ? "user" : "bot");
    if (role !== "user") el.insertAdjacentHTML("beforeend", mini());
    return el;
  }

  function bubble(role, msg) {
    var b = document.createElement("div");
    b.className = "mi-msg " + (role === "user" ? "user" : "bot");
    b.textContent = msg;
    return b;
  }

  function addMsg(role, msg, opts) {
    opts = opts || {};
    var r = row(role);
    var b = bubble(role, opts.reveal ? "" : msg);
    r.appendChild(b);
    body.appendChild(r);
    if (!opts.silent) {
      saved.msgs.push({ r: role, t: msg });
      persist();
    }
    if (opts.reveal) reveal(b, msg);
    scroll();
    return b;
  }

  // Types a reply out in front of the visitor, a few characters at a time.
  function reveal(el, full) {
    flushReveal();
    if (reduced || full.length < 12) {
      el.textContent = full;
      return;
    }
    var i = 0;
    var step = Math.max(2, Math.ceil(full.length / 110));
    revealDone = function () {
      el.textContent = full;
      scroll();
    };
    setState("type");
    revealTimer = setInterval(function () {
      i += step;
      if (i >= full.length) {
        flushReveal();
        return;
      }
      el.textContent = full.slice(0, i);
      scroll();
    }, 22);
  }

  function flushReveal() {
    if (revealTimer) clearInterval(revealTimer);
    revealTimer = null;
    if (revealDone) revealDone();
    revealDone = null;
  }

  function addCta(silent) {
    var el = document.createElement("div");
    el.className = "mi-msg cta";
    var w = contactLink("whatsapp");
    var p = contactLink("phone");
    el.innerHTML =
      (w ? '<a class="mi-cta wa" href="' + w + '" target="_blank" rel="noopener">WhatsApp pe baat karein</a>' : "") +
      (p ? '<a class="mi-cta" href="' + p + '">Call karein</a>' : "");
    body.appendChild(el);
    if (!silent) {
      saved.msgs.push({ r: "cta", t: "" });
      persist();
    }
    scroll();
  }

  function showTyping() {
    hideTyping();
    typingEl = row("bot");
    typingEl.classList.add("typing");
    typingEl.insertAdjacentHTML("beforeend", '<div class="mi-typing" aria-label="Mistri is typing"><i></i><i></i><i></i></div>');
    body.appendChild(typingEl);
    scroll();
  }

  function hideTyping() {
    if (typingEl && typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
    typingEl = null;
  }

  function setBusy(v) {
    busy = v;
    sendBtn.disabled = v;
    input.disabled = v;
    if (!v && !panel.hidden) input.focus();
  }

  function renderChips() {
    chips.innerHTML = "";
    CHIPS.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mi-chip";
      b.textContent = c[0];
      b.addEventListener("click", function () {
        send(c[1]);
      });
      chips.appendChild(b);
    });
    chips.hidden = saved.msgs.length > 0;
  }

  function restore() {
    var r = row("bot");
    r.appendChild(bubble("bot", text("greeting")));
    body.appendChild(r);
    saved.msgs.forEach(function (m) {
      if (m.r === "cta") addCta(true);
      else addMsg(m.r, m.t, { silent: true });
    });
  }

  /* ----------------------------------------------------------------- send */

  function fallback(code) {
    var msg =
      code === 429
        ? "Aaj ke liye is chat ki limit poori ho gayi ji. Aap seedhe WhatsApp ya call kar lijiye, team turant madad karegi."
        : code === 503
        ? "Mistri abhi thoda busy hai ji. Thodi der baad dobara try kijiye, ya seedhe WhatsApp ya call kar lijiye."
        : "Maaf kijiye ji, abhi connection mein dikkat hai. Aap WhatsApp ya call karke seedhe humse baat kar sakte hain.";
    setState("idle", "Network ki dikkat hai ji.");
    addMsg("bot", msg);
    addCta();
  }

  function send(raw) {
    var msg = String(raw || input.value).trim().slice(0, 600);
    if (!msg || busy) return;
    flushReveal();
    clearTimeout(idleTimer);
    clearTimeout(listenTimer);
    input.value = "";
    chips.hidden = true;
    addMsg("user", msg);
    setBusy(true);
    setState("think");
    showTyping();
    track("mistri_message", { page: location.pathname });

    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (ctl) ctl.abort();
    }, 45000);

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cfg.supabaseAnonKey || "" },
      body: JSON.stringify({ message: msg, session_id: saved.sid || undefined, page: location.pathname }),
      signal: ctl ? ctl.signal : undefined,
    })
      .then(function (r) {
        return r.json().then(function (d) {
          return { status: r.status, ok: r.ok, d: d };
        });
      })
      .then(function (res) {
        hideTyping();
        if (!res.ok || !res.d || !res.d.reply) return fallback(res.status);
        saved.sid = res.d.session_id || saved.sid;
        nod();
        addMsg("bot", res.d.reply, { reveal: true });
        if (res.d.lead_saved) {
          setState("happy");
          addCta();
          track("mistri_lead", { page: location.pathname });
          settle(4500);
        } else {
          if (reduced || res.d.reply.length < 12) setState("idle", "Aur kuch poochna hai ji?");
          else settle(Math.min(6000, 900 + res.d.reply.length * 22));
        }
      })
      .catch(function () {
        hideTyping();
        fallback(0);
      })
      .then(function () {
        clearTimeout(timer);
        setBusy(false);
      });
  }

  /* ----------------------------------------------------------- open / hide */

  function open() {
    clearTimeout(waveTimer);
    panel.hidden = false;
    root.classList.add("is-open");
    sayShow(true);
    launcher.setAttribute("aria-expanded", "true");
    refreshLinks();
    if (saved.msgs.length) setState("idle", "Wapas aaye ji! Boliye.");
    else {
      setState("hello");
      settle(3800);
    }
    track("mistri_open", { page: location.pathname });
    setTimeout(function () {
      input.focus();
      scroll();
    }, 60);
  }

  function close() {
    flushReveal();
    clearTimeout(idleTimer);
    clearTimeout(listenTimer);
    panel.hidden = true;
    root.classList.remove("is-open");
    sayShow(false);
    setState("idle");
    launcher.setAttribute("aria-expanded", "false");
    if (!minimised) launcher.focus();
  }

  function setMinimised(v) {
    if (v && !panel.hidden) close();
    minimised = v;
    try {
      sessionStorage.setItem("obs.mistri.min", v ? "1" : "0");
    } catch (e) {}
    charEl.hidden = v;
    backBtn.hidden = !v;
    sayShow(false);
    if (v) backBtn.focus();
    else {
      launcher.focus();
      wave(3200);
    }
  }

  launcher.addEventListener("click", function () {
    if (panel.hidden) open();
    else close();
  });
  say.addEventListener("click", function () {
    if (panel.hidden) open();
  });
  hideBtn.addEventListener("click", function () {
    setMinimised(true);
  });
  backBtn.addEventListener("click", function () {
    setMinimised(false);
  });
  root.querySelector(".mi-close").addEventListener("click", close);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) close();
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    send();
  });

  // He listens while the visitor types.
  input.addEventListener("input", function () {
    if (busy || !input.value) return;
    clearTimeout(idleTimer);
    clearTimeout(listenTimer);
    setState("listen");
    listenTimer = setTimeout(function () {
      if (!busy) setState("idle", "Likh ke bhejiye ji.");
    }, 2200);
  });

  restore();
  renderChips();
  setState("hello");
  if (minimised) {
    charEl.hidden = true;
    backBtn.hidden = false;
  } else if (!reduced) {
    // Greet on arrival (with a nudge the first time), then wave again now and then.
    setTimeout(function () {
      var nudged = false;
      try {
        nudged = !!sessionStorage.getItem("obs.mistri.tip");
        sessionStorage.setItem("obs.mistri.tip", "1");
      } catch (e) {}
      wave(4500, nudged ? undefined : text("tip"));
    }, 2500);
    setInterval(function () {
      if (panel.hidden && !minimised && !document.hidden) wave(2600);
    }, 28000);
  } else {
    setState("idle");
  }
})();
