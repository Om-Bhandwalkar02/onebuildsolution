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
    think: "Ek minute ji, dekh leta hoon…",
    type: "Haan ji, suniye…",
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

  // Mistri is a person: a site foreman in a yellow hard hat, a moustache and a
  // rolled-up plan in his hand. His face, brows, eyes, mouth and waving arm are
  // separate parts so the chat can drive them (see the data-s rules in mistri.css).
  var SKIN = "#C68A5C", SKIN_D = "#AE7449", INK = "#1D1B18";

  function hat() {
    return (
      // steel-blue hard hat with an oak band and the OneBuildSolution "O." tile
      '<path d="M68 72Q68 22 110 22Q152 22 152 72Z" fill="#35566E"/><path d="M99 24Q110 18 121 24L121 72H99Z" fill="#2A4558"/>' +
      '<path d="M68.4 61H151.6L152 72H68Z" fill="#A8703F"/>' +
      '<path d="M76 56Q80 36 100 29" fill="none" stroke="#8FB0C6" stroke-width="3.5" stroke-linecap="round" opacity="0.9"/>' +
      '<rect x="58" y="68" width="104" height="10" rx="5" fill="#1F3545"/><rect x="58" y="68" width="104" height="6" rx="3" fill="#35566E"/>' +
      '<rect x="97" y="34" width="26" height="24" rx="6" fill="#EDEBE6"/><circle cx="108" cy="46" r="6" fill="none" stroke="#22201C" stroke-width="3.5"/><circle cx="116" cy="52" r="2.6" fill="#A8703F"/>'
    );
  }

  function faceBase(extra) {
    return (
      '<ellipse cx="76" cy="102" rx="7" ry="9" fill="' + SKIN_D + '"/><ellipse cx="144" cy="102" rx="7" ry="9" fill="' + SKIN_D + '"/>' +
      '<path d="M78 76Q78 70 110 70Q142 70 142 76L142 108Q142 140 110 142Q78 140 78 108Z" fill="' + SKIN + '"/>' +
      '<path d="M79 98Q78 114 85 124" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" opacity="0.85"/><path d="M141 98Q142 114 135 124" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" opacity="0.85"/>' +
      extra
    );
  }

  function mustache() {
    return '<path d="M86 122Q98 112 110 119Q122 112 134 122Q126 129 110 123Q94 129 86 122Z" fill="' + INK + '"/>';
  }

  function avatar(state) {
    var eye = function (x) {
      return '<g class="mi-blink"><ellipse cx="' + x + '" cy="101" rx="6.5" ry="7" fill="#fff"/><circle class="hm-pupil" cx="' + x + '" cy="102" r="3.4" fill="' + INK + '"/></g>';
    };
    return (
      '<div class="mi-av" data-s="' + state + '" aria-hidden="true"><svg viewBox="0 0 220 360">' +
      // ground shadow and legs stay still
      '<ellipse cx="110" cy="352" rx="48" ry="6" fill="#22201C" opacity="0.2"/>' +
      '<rect x="82" y="250" width="26" height="86" rx="9" fill="#4A4640"/><rect x="112" y="250" width="26" height="86" rx="9" fill="#4A4640"/>' +
      '<path d="M76 332H110V344Q110 350 104 350H80Q72 350 72 342Z" fill="#8F5C30"/><path d="M110 332H144L148 342Q148 350 140 350H116Q110 350 110 344Z" fill="#8F5C30"/>' +
      '<rect x="72" y="344" width="38" height="6" rx="3" fill="#22201C"/><rect x="110" y="344" width="38" height="6" rx="3" fill="#22201C"/>' +
      '<g class="mi-float">' +
      // the arm that holds the rolled plan
      '<g><rect x="56" y="150" width="20" height="46" rx="10" fill="#35566E"/><rect x="59" y="188" width="15" height="34" rx="7.5" fill="' + SKIN + '"/>' +
      '<g transform="rotate(14 70 236)"><rect x="58" y="206" width="15" height="58" rx="7.500" fill="#7FA3BA" stroke="' + INK + '" stroke-width="2"/><rect x="58" y="222" width="15" height="5" fill="#EDEBE6"/><rect x="58" y="248" width="15" height="4" fill="#EDEBE6"/></g>' +
      '<circle cx="67" cy="226" r="9" fill="' + SKIN + '"/></g>' +
      // torso
      '<rect x="100" y="132" width="20" height="20" fill="' + SKIN_D + '"/>' +
      '<path d="M74 160Q74 146 92 146H128Q146 146 146 160L150 256Q110 264 70 256Z" fill="#35566E"/>' +
      '<path d="M96 146L110 168L124 146Z" fill="' + SKIN_D + '"/><path d="M92 146L110 172L102 148Z" fill="#EDEBE6"/><path d="M128 146L110 172L118 148Z" fill="#EDEBE6"/>' +
      '<line x1="110" y1="172" x2="110" y2="252" stroke="#243C4D" stroke-width="2"/>' +
      // charcoal work vest with oak reflective stripes and the company logo patch
      '<path d="M74 160Q74 146 92 146L98 150L106 184L104 258Q86 258 70.500 256Z" fill="#22201C"/><path d="M146 160Q146 146 128 146L122 150L114 184L116 258Q134 258 149.500 256Z" fill="#22201C"/>' +
      '<rect x="71.500" y="212" width="33" height="7" fill="#A8703F"/><rect x="115.500" y="212" width="33" height="7" fill="#A8703F"/>' +
      '<rect x="122" y="168" width="20" height="20" rx="5" fill="#EDEBE6"/><circle cx="130" cy="177" r="5" fill="none" stroke="#22201C" stroke-width="3"/><circle cx="136" cy="183" r="2.2" fill="#A8703F"/>' +
      '<rect x="82" y="222" width="56" height="22" rx="3" fill="#EDEBE6"/>' +
      '<g font-family="Archivo, sans-serif" font-weight="800" text-anchor="middle" font-size="10.500"><text x="110" y="232" textLength="50" lengthAdjust="spacingAndGlyphs" fill="#22201C">OneBuild</text><text x="110" y="242" textLength="50" lengthAdjust="spacingAndGlyphs" fill="#8F5C30">Solution</text></g>' +
      '<rect x="72" y="246" width="78" height="9" fill="#22201C"/><rect x="104" y="244" width="12" height="13" rx="2" fill="#A8703F"/>' +
      '<rect x="80" y="252" width="16" height="16" rx="4" fill="#EDEBE6" stroke="#A8703F" stroke-width="2.500"/><rect x="84" y="256" width="8" height="3" rx="1.5" fill="#22201C"/>' +
      // head
      '<g class="hm-head">' + faceBase(
        '<g class="hm-brows" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"><path class="hm-brow-l" d="M89 90Q97 85 105 89"/><path class="hm-brow-r" d="M115 89Q123 85 131 90"/></g>' +
        '<g class="mi-eyes">' + eye(97) + eye(123) + "</g>" +
        '<g class="mi-eyes-h" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"><path d="M90 104Q97 94 104 104"/><path d="M116 104Q123 94 130 104"/></g>' +
        '<path d="M109 106Q115 116 107 118" fill="none" stroke="' + SKIN_D + '" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="88" cy="116" r="5" fill="#E0846A" opacity="0.35"/><circle cx="132" cy="116" r="5" fill="#E0846A" opacity="0.35"/>'
      ) + mustache() +
      '<path class="mi-m-smile" d="M100 129Q110 137 120 129" fill="none" stroke="#5A261C" stroke-width="3" stroke-linecap="round"/>' +
      '<path class="mi-m-flat" d="M103 131H117" fill="none" stroke="#5A261C" stroke-width="3" stroke-linecap="round"/>' +
      '<g class="mi-m-open"><path d="M100 127Q110 146 120 127Z" fill="#5A261C"/><path d="M104 136Q110 140 116 136Q110 133 104 136Z" fill="#D9695A"/></g>' +
      hat() + "</g>" +
      // the waving arm
      '<g class="mi-arm"><rect x="144" y="150" width="20" height="46" rx="10" fill="#35566E"/><rect x="146" y="188" width="15" height="34" rx="7.5" fill="' + SKIN + '"/><circle cx="153.500" cy="228" r="10" fill="' + SKIN + '"/>' +
      '<rect x="147" y="233" width="13" height="4" rx="2" fill="' + SKIN_D + '" opacity="0.6"/></g>' +
      "</g></svg></div>"
    );
  }

  // The same man, head only: beside each message, in the header, and as the "show Mistri" button.
  function mini() {
    return (
      '<span class="mi-mini" aria-hidden="true"><svg viewBox="56 14 108 134">' + faceBase(
        '<ellipse cx="97" cy="101" rx="6.5" ry="7" fill="#fff"/><circle cx="97" cy="102" r="3.4" fill="' + INK + '"/><ellipse cx="123" cy="101" rx="6.5" ry="7" fill="#fff"/><circle cx="123" cy="102" r="3.4" fill="' + INK + '"/>' +
        '<path d="M89 90Q97 85 105 89M115 89Q123 85 131 90" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>'
      ) + mustache() +
      '<path d="M100 129Q110 137 120 129" fill="none" stroke="#5A261C" stroke-width="3" stroke-linecap="round"/>' + hat() + "</svg></span>"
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
