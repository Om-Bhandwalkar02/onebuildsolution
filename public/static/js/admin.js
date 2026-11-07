/* OneBuildSolution — content manager.
 *
 * A form-driven admin for the Supabase tables. Sign-in uses Supabase Auth; what
 * the signed-in user may actually change is decided by the Row Level Security
 * policies in supabase/setup.sql, not by this script.
 */
(function () {
  "use strict";

  var api = window.OBS.api;
  var app = document.getElementById("app");

  /* ----------------------------------------------------------- resources -- */

  var CATEGORIES = [
    ["construction", "Construction"],
    ["interior-design", "Interior Design"],
    ["renovation", "Renovation"],
  ];

  var RESOURCES = {
    projects: {
      label: "Projects",
      singular: "project",
      table: "projects",
      order: "order.asc,id.asc",
      columns: [["title", "Title"], ["category", "Category"], ["location", "Location"], ["is_featured", "Featured"], ["order", "Order"]],
      fields: [
        { name: "title", label: "Title", type: "text", required: true, max: 160 },
        { name: "slug", label: "URL slug", type: "text", required: true, slugFrom: "title", hint: "Used in the address: /projects/your-slug" },
        { name: "category", label: "Category", type: "select", options: CATEGORIES, required: true },
        { name: "location", label: "Location", type: "text" },
        { name: "year", label: "Year", type: "text" },
        { name: "summary", label: "Short summary", type: "text", max: 280, hint: "Shown on project cards." },
        { name: "description", label: "Description", type: "textarea", rows: 6, required: true },
        { name: "before_image_url", label: "Before image", type: "image" },
        { name: "after_image_url", label: "After image (also the cover)", type: "image" },
        { name: "gallery_urls", label: "Gallery images", type: "images", hint: "One image address per line." },
        { name: "testimonial", label: "Client testimonial", type: "textarea", rows: 3 },
        { name: "testimonial_author", label: "Testimonial author", type: "text" },
        { name: "is_featured", label: "Featured", type: "checkbox" },
        { name: "order", label: "Display order", type: "number", hint: "Lower numbers come first." },
      ],
    },
    services: {
      label: "Services",
      singular: "service",
      table: "services",
      order: "order.asc,id.asc",
      columns: [["name", "Name"], ["tagline", "Tagline"], ["order", "Order"]],
      fields: [
        { name: "name", label: "Name", type: "text", required: true },
        { name: "slug", label: "URL slug", type: "text", required: true, slugFrom: "name", hint: "Must match a project category (construction, interior-design, renovation) to list related projects." },
        { name: "tagline", label: "Tagline", type: "text", max: 200 },
        { name: "description", label: "Description", type: "textarea", rows: 4, required: true },
        { name: "icon", label: "Badge colour", type: "select", options: [["steel", "Steel blue"], ["oak", "Oak"], ["renovation", "Charcoal"]] },
        { name: "image_url", label: "Card image", type: "image" },
        { name: "intro", label: "Detail page intro", type: "textarea", rows: 4 },
        { name: "capabilities", label: "What's included", type: "textarea", rows: 5, hint: "One item per line." },
        { name: "outcome", label: "The outcome", type: "text" },
        { name: "detail_image_url", label: "Detail page image", type: "image" },
        { name: "order", label: "Display order", type: "number" },
      ],
    },
    team_members: {
      label: "Team",
      singular: "team member",
      table: "team_members",
      order: "order.asc,id.asc",
      columns: [["name", "Name"], ["role", "Role"], ["order", "Order"]],
      fields: [
        { name: "name", label: "Name", type: "text", required: true },
        { name: "role", label: "Role", type: "text" },
        { name: "bio", label: "Bio", type: "textarea", rows: 4 },
        { name: "photo_url", label: "Photo", type: "image" },
        { name: "order", label: "Display order", type: "number" },
      ],
    },
    posts: {
      label: "Journal",
      singular: "post",
      table: "posts",
      order: "published_at.desc",
      columns: [["title", "Title"], ["author", "Author"], ["is_published", "Published"], ["published_at", "Date"]],
      fields: [
        { name: "title", label: "Title", type: "text", required: true, max: 200 },
        { name: "slug", label: "URL slug", type: "text", required: true, slugFrom: "title", hint: "Used in the address: /blog/your-slug" },
        { name: "excerpt", label: "Excerpt", type: "text", max: 300, hint: "Shown on post cards." },
        { name: "body", label: "Body", type: "textarea", rows: 14, required: true, hint: "Separate paragraphs with a blank line." },
        { name: "cover_image_url", label: "Cover image", type: "image" },
        { name: "author", label: "Author", type: "text" },
        { name: "is_published", label: "Published", type: "checkbox", default: true, hint: "Untick to keep it as a draft." },
        { name: "published_at", label: "Publish date", type: "datetime" },
      ],
    },
  };

  RESOURCES.chat_knowledge = {
    label: "Mistri knowledge",
    singular: "knowledge entry",
    table: "chat_knowledge",
    order: "order.asc,id.asc",
    columns: [["topic", "Topic"], ["is_active", "Active"], ["order", "Order"]],
    fields: [
      { name: "topic", label: "Topic", type: "text", required: true, max: 160 },
      { name: "content", label: "What Mistri may say", type: "textarea", rows: 8, required: true, hint: "Plain, accurate facts only. Mistri will not state anything that is not written here or in the site details." },
      { name: "is_active", label: "Active", type: "checkbox", default: true, hint: "Untick to stop Mistri using this entry." },
      { name: "order", label: "Display order", type: "number" },
    ],
  };

  var LEADS = {
    contact_submissions: {
      label: "Enquiries",
      columns: [["created_at", "Received"], ["name", "Name"], ["phone", "Phone"], ["email", "Email"], ["project_type", "Type"], ["message", "Message"]],
    },
    quote_requests: {
      label: "Quotes",
      columns: [["created_at", "Received"], ["name", "Name"], ["phone", "Phone"], ["email", "Email"], ["category", "Category"], ["size_label", "Size"], ["scope_labels", "Scope"], ["package_label", "Package"], ["estimate", "Estimate"], ["timeline_label", "Timeline"]],
    },
  };

  var CONTENT_GROUPS = [
    ["settings", "Contact details", "/"],
    ["global", "Menu, footer & banners", "/"],
    ["index", "Home page", "/"],
    ["about", "About page", "/about"],
    ["team", "Team page", "/team"],
    ["blog", "Journal page", "/blog"],
    ["contact", "Contact page", "/contact"],
    ["chat", "Mistri texts", "/"],
    ["privacy", "Privacy page", "/privacy"],
    ["estimate", "Quote pages", "/estimate"],
    ["seo", "Page titles (SEO)", "/"],
    ["404", "Not-found page", "/404"],
  ];

  var INTRO = {
    settings: "Used everywhere on the site: footer, contact section, call buttons and WhatsApp links.",
    global: "Text shared across pages — the menu, footer and call-to-action banner. Change it once and it updates on every page.",
    seo: "The title shown in the browser tab and the description shown on Google.",
  };

  var SECTIONS = [
    { id: "content", label: "Content", items: Object.keys(RESOURCES).filter(function (k) { return k !== "chat_knowledge"; }).map(function (k) { return ["resource", k, RESOURCES[k].label]; }) },
    { id: "site", label: "Site content", items: CONTENT_GROUPS.map(function (g) { return ["content", g[0], g[1]]; }) },
    { id: "mistri", label: "Mistri chat", items: [["resource", "chat_knowledge", "Knowledge"], ["chat", "sessions", "Conversations"]] },
    { id: "leads", label: "Leads", items: Object.keys(LEADS).map(function (k) { return ["lead", k, LEADS[k].label]; }) },
  ];

  /* ------------------------------------------------------------- helpers -- */

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slugify(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);
  }

  function inr(n) {
    return "₹" + Number(n).toLocaleString("en-IN");
  }

  function fmtDate(v) {
    var d = new Date(v);
    return isNaN(d) ? "" : d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  function ago(v) {
    var s = (Date.now() - new Date(v).getTime()) / 1000;
    if (isNaN(s)) return "";
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + " min ago";
    if (s < 86400) return Math.round(s / 3600) + " h ago";
    if (s < 86400 * 14) return Math.round(s / 86400) + " d ago";
    return fmtDate(v);
  }

  function toLocalInput(v) {
    var d = v ? new Date(v) : new Date();
    if (isNaN(d)) d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }

  function preview(text, n) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    return t.length > n ? t.slice(0, n - 1) + "…" : t;
  }

  function categoryLabel(v) {
    return (CATEGORIES.filter(function (c) { return c[0] === v; })[0] || [0, v])[1];
  }

  var toastTimer;
  function toast(message, isError) {
    var el = document.getElementById("toast");
    el.textContent = message;
    el.className = "toast show" + (isError ? " error" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.className = "toast";
    }, 4200);
  }

  async function token() {
    var t = await api.accessToken();
    if (!t) {
      showLogin("Your session expired. Please sign in again.");
      throw new Error("signed-out");
    }
    return t;
  }

  function fail(e) {
    if (e && e.message !== "signed-out") toast(e.message, true);
  }

  /* ------------------------------------------------------------- dialogs -- */

  function openModal(html, onClose) {
    var wrap = document.createElement("div");
    wrap.className = "modal";
    wrap.innerHTML = '<div class="modal-card" role="dialog" aria-modal="true">' + html + "</div>";
    document.body.appendChild(wrap);
    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      wrap.remove();
      document.removeEventListener("keydown", onKey);
      if (onClose) onClose();
    }
    function onKey(e) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap || e.target.hasAttribute("data-close")) close();
    });
    return { el: wrap, close: close };
  }

  function confirmDialog(title, text, label, danger) {
    return new Promise(function (resolve) {
      var answered = false;
      var m = openModal(
        "<h2>" + esc(title) + "</h2><p>" + esc(text) + '</p><div class="modal-actions"><button class="btn" data-close>Cancel</button><button class="btn ' +
          (danger ? "danger" : "primary") + '" data-yes>' + esc(label) + "</button></div>",
        function () {
          if (!answered) resolve(false);
        }
      );
      var yes = m.el.querySelector("[data-yes]");
      yes.focus();
      yes.addEventListener("click", function () {
        answered = true;
        m.close();
        resolve(true);
      });
    });
  }

  /* --------------------------------------------------------- unsaved guard -- */

  var dirty = false;

  function setDirty(value) {
    dirty = value;
    var state = document.getElementById("dirty-state");
    if (state) state.hidden = !value;
  }

  async function leave() {
    if (!dirty) return true;
    var ok = await confirmDialog("Discard unsaved changes?", "You have changes that haven't been saved yet.", "Discard", true);
    if (ok) setDirty(false);
    return ok;
  }

  window.addEventListener("beforeunload", function (e) {
    if (dirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      var btn = document.querySelector("[data-save]");
      if (btn && !btn.disabled) {
        e.preventDefault();
        btn.click();
      } else if (btn) {
        e.preventDefault();
      }
    }
  });

  /* --------------------------------------------------------------- login -- */

  function brand(light) {
    return '<div class="brand' + (light ? " light" : "") + '"><span class="mark">O</span><span class="word">OneBuildSolution<span class="dot">.</span></span></div>';
  }

  function showLogin(message) {
    setDirty(false);
    app.innerHTML =
      '<div class="login"><form class="card login-card" id="login-form" novalidate>' + brand() +
      "<h1>Sign in to the CMS</h1>" +
      (message ? '<p class="notice">' + esc(message) + "</p>" : "") +
      '<label>Email<input type="email" name="email" autocomplete="username" required autofocus /></label>' +
      '<label>Password<span class="pw"><input type="password" name="password" autocomplete="current-password" required />' +
      '<button type="button" class="link" id="show-pw">Show</button></span></label>' +
      '<p class="error" id="login-error" hidden></p>' +
      '<button class="btn primary" type="submit">Sign in</button></form></div>';

    var form = document.getElementById("login-form");
    document.getElementById("show-pw").addEventListener("click", function (e) {
      var input = form.password;
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      e.target.textContent = show ? "Hide" : "Show";
    });

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var err = document.getElementById("login-error");
      err.hidden = true;
      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      btn.textContent = "Signing in…";
      try {
        await api.signIn(form.email.value.trim(), form.password.value);
        await start();
      } catch (ex) {
        err.textContent = /invalid login/i.test(ex.message) ? "Incorrect email or password." : ex.message;
        err.hidden = false;
        btn.disabled = false;
        btn.textContent = "Sign in";
      }
    });
  }

  function showMessage(title, body, withSignOut) {
    app.innerHTML =
      '<div class="login"><div class="card login-card">' + brand() + "<h1>" + title + "</h1><p>" + body + "</p>" +
      (withSignOut ? '<button class="btn" id="signout-lone">Sign out</button>' : "") + "</div></div>";
    var b = document.getElementById("signout-lone");
    if (b) b.addEventListener("click", async function () { await api.signOut(); showLogin(); });
  }

  /* ---------------------------------------------------------------- shell -- */

  var current = { kind: "home", key: "overview" };
  var collapsed = {};
  try {
    collapsed = JSON.parse(localStorage.getItem("obs.admin.collapsed") || "{}");
  } catch (e) {}

  function saveCollapsed() {
    try {
      localStorage.setItem("obs.admin.collapsed", JSON.stringify(collapsed));
    } catch (e) {}
  }

  function shell() {
    var nav = '<button data-nav="home:overview"><span>Overview</span></button>';
    SECTIONS.forEach(function (sec) {
      nav +=
        '<div class="nav-group' + (collapsed[sec.id] ? " is-collapsed" : "") + '" data-group="' + sec.id + '">' +
        '<button class="nav-label" data-toggle="' + sec.id + '" aria-expanded="' + (collapsed[sec.id] ? "false" : "true") + '">' + sec.label +
        '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="nav-items">';
      sec.items.forEach(function (it) {
        nav += '<button data-nav="' + it[0] + ":" + it[1] + '"><span>' + it[2] + '</span><em class="count" data-count="' + it[1] + '" hidden></em></button>';
      });
      nav += "</div></div>";
    });

    var session = api.session();
    app.innerHTML =
      '<div class="layout"><aside class="side" id="side">' + brand(true) + "<nav>" + nav + "</nav>" +
      '<div class="side-foot"><a href="/" target="_blank" rel="noopener">View site ↗</a></div></aside>' +
      '<div class="scrim" id="scrim"></div>' +
      '<div class="main-wrap"><div class="topbar">' +
      '<button class="icon-btn" id="menu" aria-label="Open menu"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round"/></svg></button>' +
      '<span class="who">' + esc(session && session.email) + "</span>" +
      '<button class="btn small" id="password">Change password</button><button class="btn small primary" id="signout">Sign out</button></div>' +
      '<main class="main" id="main"></main></div></div>';

    app.querySelectorAll("[data-nav]").forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.getAttribute("data-nav").split(":");
        go(parts[0], parts[1]);
      });
    });
    app.querySelectorAll("[data-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-toggle");
        collapsed[id] = !collapsed[id];
        saveCollapsed();
        b.parentNode.classList.toggle("is-collapsed", !!collapsed[id]);
        b.setAttribute("aria-expanded", collapsed[id] ? "false" : "true");
      });
    });
    document.getElementById("signout").addEventListener("click", async function () {
      if (!(await leave())) return;
      await api.signOut();
      showLogin();
    });
    document.getElementById("password").addEventListener("click", changePassword);
    document.getElementById("menu").addEventListener("click", function () { document.body.classList.toggle("drawer"); });
    document.getElementById("scrim").addEventListener("click", function () { document.body.classList.remove("drawer"); });
  }

  async function changePassword() {
    var m = openModal(
      "<h2>Change password</h2>" +
        '<form id="pw-form" novalidate><label class="stack">New password<input type="password" name="a" autocomplete="new-password" /></label>' +
        '<label class="stack">Repeat new password<input type="password" name="b" autocomplete="new-password" /></label>' +
        '<p class="hint">At least 10 characters.</p><p class="error" id="pw-error" hidden></p>' +
        '<div class="modal-actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary" type="submit">Change password</button></div></form>'
    );
    var form = m.el.querySelector("#pw-form");
    form.a.focus();
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var err = m.el.querySelector("#pw-error");
      if (form.a.value.length < 10) err.textContent = "Use at least 10 characters.";
      else if (form.a.value !== form.b.value) err.textContent = "The two passwords don't match.";
      else err.textContent = "";
      err.hidden = !err.textContent;
      if (err.textContent) return;
      try {
        await api.changePassword(form.a.value, await token());
        m.close();
        toast("Password changed.");
      } catch (ex) {
        if (ex.message === "signed-out") return m.close();
        err.textContent = ex.message;
        err.hidden = false;
      }
    });
  }

  async function go(kind, key) {
    if (!(await leave())) return;
    current = { kind: kind, key: key };
    document.body.classList.remove("drawer");
    app.querySelectorAll("[data-nav]").forEach(function (b) {
      var on = b.getAttribute("data-nav") === kind + ":" + key;
      b.classList.toggle("active", on);
      if (on) {
        var group = b.closest(".nav-group");
        if (group && group.classList.contains("is-collapsed")) {
          group.classList.remove("is-collapsed");
          collapsed[group.getAttribute("data-group")] = false;
          saveCollapsed();
        }
      }
    });
    main().scrollTop = 0;
    window.scrollTo(0, 0);
    if (kind === "home") homeView();
    else if (kind === "resource") listView(key);
    else if (kind === "content") contentView(key);
    else if (kind === "chat") chatView();
    else leadView(key);
  }

  function main() {
    return document.getElementById("main");
  }

  function loading(label) {
    return '<p class="muted pad">' + (label || "Loading…") + "</p>";
  }

  /* ------------------------------------------------------------ overview -- */

  var LEAD_WINDOW_DAYS = 7;

  function recent(rows) {
    var cutoff = Date.now() - LEAD_WINDOW_DAYS * 86400000;
    return rows.filter(function (r) { return new Date(r.created_at).getTime() >= cutoff; }).length;
  }

  var STATUSES = [["new", "New"], ["contacted", "Contacted"], ["visit", "Site visit booked"], ["won", "Won"], ["lost", "Lost"]];

  function statusLabel(v) {
    return (STATUSES.filter(function (x) { return x[0] === v; })[0] || [0, "New"])[1];
  }

  function hasStatus(rows) {
    return !!rows.length && Object.prototype.hasOwnProperty.call(rows[0], "status");
  }

  // Leads still waiting for a first reply (or, before status tracking exists, those from the last 7 days).
  function pending(rows) {
    if (hasStatus(rows)) return rows.filter(function (r) { return r.status === "new"; }).length;
    return recent(rows);
  }

  function setCount(key, n) {
    var el = app.querySelector('[data-count="' + key + '"]');
    if (!el) return;
    el.textContent = n;
    el.hidden = !n;
  }

  async function homeView() {
    main().innerHTML = '<div class="head"><h1>Overview</h1></div><div class="card">' + loading() + "</div>";
    var t;
    try {
      t = await token();
    } catch (e) {
      return;
    }
    var get = function (table, q) {
      return api.select(table, q, t).catch(function () { return []; });
    };
    var data = await Promise.all([
      get("projects", "select=id"),
      get("services", "select=id"),
      get("team_members", "select=id"),
      get("posts", "select=id,is_published"),
      get("contact_submissions", "select=*&order=created_at.desc&limit=200"),
      get("quote_requests", "select=*&order=created_at.desc&limit=200"),
    ]);
    var enquiries = data[4], quotes = data[5];
    setCount("contact_submissions", pending(enquiries));
    setCount("quote_requests", pending(quotes));

    function stat(label, n, go, extra) {
      return '<button class="stat" data-go="' + go + '"><span class="num">' + n + '</span><span class="lbl">' + label + "</span>" + (extra ? '<span class="sub">' + extra + "</span>" : "") + "</button>";
    }
    var drafts = data[3].filter(function (p) { return !p.is_published; }).length;
    var html =
      '<div class="head"><div><h1>Overview</h1><p class="muted">Welcome back. Here is what is happening on the site.</p></div></div>' +
      '<div class="stats">' +
      stat("New enquiries", pending(enquiries), "lead:contact_submissions", (hasStatus(enquiries) ? "waiting for a reply" : "last " + LEAD_WINDOW_DAYS + " days") + " · " + enquiries.length + " total") +
      stat("New quote requests", pending(quotes), "lead:quote_requests", (hasStatus(quotes) ? "waiting for a reply" : "last " + LEAD_WINDOW_DAYS + " days") + " · " + quotes.length + " total") +
      stat("Projects", data[0].length, "resource:projects") +
      stat("Services", data[1].length, "resource:services") +
      stat("Team", data[2].length, "resource:team_members") +
      stat("Journal posts", data[3].length, "resource:posts", drafts ? drafts + " draft" + (drafts > 1 ? "s" : "") : "") +
      "</div>" +
      '<h2 class="block-title">Quick actions</h2><div class="quick">' +
      '<button class="btn primary" data-do="new:projects">Add a project</button>' +
      '<button class="btn" data-do="new:posts">Write a journal post</button>' +
      '<button class="btn" data-go="content:settings">Edit phone &amp; contact details</button>' +
      '<button class="btn" data-go="content:index">Edit home page text</button></div>' +
      '<div class="two">' +
      '<div><h2 class="block-title">Latest enquiries</h2><div class="card feed">' + feed(enquiries.slice(0, 5), function (r) {
        return [r.name, esc(r.project_type) + " — " + esc(preview(r.message, 70)), r.created_at, r.phone];
      }, "lead:contact_submissions", "No enquiries yet.") + "</div></div>" +
      '<div><h2 class="block-title">Latest quote requests</h2><div class="card feed">' + feed(quotes.slice(0, 5), function (r) {
        return [r.name, esc(categoryLabel(r.category)) + " — " + inr(r.estimate_low) + " to " + inr(r.estimate_high), r.created_at, r.phone];
      }, "lead:quote_requests", "No quote requests yet.") + "</div></div></div>";
    main().innerHTML = html;
    bindActions(main());
  }

  function feed(rows, map, target, empty) {
    if (!rows.length) return '<p class="muted pad">' + empty + "</p>";
    return rows.map(function (r) {
      var m = map(r);
      var fresh = Date.now() - new Date(r.created_at).getTime() < 48 * 3600000;
      return '<button class="feed-row" data-go="' + target + '"><span class="feed-top"><strong>' + esc(m[0]) + "</strong>" +
        (fresh ? '<span class="pill">New</span>' : "") + '<span class="when">' + esc(ago(m[2])) + "</span></span>" +
        '<span class="feed-text">' + m[1] + '</span><span class="feed-phone">' + esc(m[3]) + "</span></button>";
    }).join("");
  }

  function bindActions(scope) {
    scope.querySelectorAll("[data-go]").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = b.getAttribute("data-go").split(":");
        go(p[0], p[1]);
      });
    });
    scope.querySelectorAll("[data-do]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var p = b.getAttribute("data-do").split(":");
        if (!(await leave())) return;
        current = { kind: "resource", key: p[1] };
        app.querySelectorAll("[data-nav]").forEach(function (n) { n.classList.toggle("active", n.getAttribute("data-nav") === "resource:" + p[1]); });
        editView(p[1], null);
      });
    });
  }

  /* ----------------------------------------------------------- list view -- */

  function cell(col, row) {
    var v = row[col];
    if (typeof v === "boolean") return v ? '<span class="pill ok">Yes</span>' : '<span class="pill">No</span>';
    if (col === "created_at" || col === "published_at") return esc(fmtDate(v));
    if (col === "category") return esc(categoryLabel(v));
    return esc(v);
  }

  async function listView(key) {
    var res = RESOURCES[key];
    main().innerHTML =
      '<div class="head"><h1>' + res.label + '</h1><button class="btn primary" id="add">Add ' + res.singular + "</button></div>" +
      '<div class="toolbar"><input type="search" id="q" placeholder="Search ' + res.label.toLowerCase() + '…" /><span class="muted" id="count"></span></div>' +
      '<div id="list" class="card">' + loading() + "</div>";
    document.getElementById("add").addEventListener("click", function () { editView(key, null); });

    var rows;
    try {
      rows = await api.select(res.table, "select=*&order=" + res.order, await token());
    } catch (e) {
      if (e.message !== "signed-out") document.getElementById("list").innerHTML = '<p class="error pad">' + esc(e.message) + "</p>";
      return;
    }

    var list = document.getElementById("list");
    var q = document.getElementById("q");
    var count = document.getElementById("count");

    function render() {
      var term = q.value.trim().toLowerCase();
      var shown = rows.filter(function (r) {
        return !term || res.columns.some(function (c) { return String(r[c[0]] == null ? "" : r[c[0]]).toLowerCase().indexOf(term) !== -1; });
      });
      count.textContent = shown.length + (shown.length === 1 ? " item" : " items");
      if (!shown.length) {
        list.innerHTML = '<div class="empty"><p>' + (rows.length ? "Nothing matches “" + esc(q.value) + "”." : "Nothing here yet.") + "</p>" +
          (rows.length ? "" : '<button class="btn primary" id="empty-add">Add the first ' + res.singular + "</button>") + "</div>";
        var ea = document.getElementById("empty-add");
        if (ea) ea.addEventListener("click", function () { editView(key, null); });
        return;
      }
      var html = "<table><thead><tr>" + res.columns.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "<th></th></tr></thead><tbody>";
      shown.forEach(function (r) {
        html += '<tr class="click" data-id="' + r.id + '">' + res.columns.map(function (c) { return "<td>" + cell(c[0], r) + "</td>"; }).join("") +
          '<td class="actions"><button class="link" data-edit="' + r.id + '">Edit</button><button class="link danger" data-del="' + r.id + '">Delete</button></td></tr>';
      });
      list.innerHTML = html + "</tbody></table>";
    }
    render();
    q.addEventListener("input", render);

    list.addEventListener("click", async function (ev) {
      var del = ev.target.closest("[data-del]");
      var tr = ev.target.closest("tr[data-id]");
      if (del) {
        var row = rows.filter(function (r) { return String(r.id) === del.getAttribute("data-del"); })[0];
        var ok = await confirmDialog("Delete this " + res.singular + "?", "“" + preview(row[res.columns[0][0]], 60) + "” will be removed permanently. This can't be undone.", "Delete", true);
        if (!ok) return;
        try {
          await api.remove(res.table, row.id, await token());
          toast("Deleted.");
          listView(key);
        } catch (e) {
          fail(e);
        }
      } else if (tr) {
        editView(key, rows.filter(function (r) { return String(r.id) === tr.getAttribute("data-id"); })[0]);
      }
    });
  }

  /* ------------------------------------------------------------ edit view -- */

  function fieldHtml(f, value) {
    var id = "f-" + f.name;
    var v = value == null ? "" : value;
    var label = '<label for="' + id + '">' + f.label + (f.required ? ' <span class="req">*</span>' : "") + "</label>";
    var hint = f.hint ? '<p class="hint">' + esc(f.hint) + "</p>" : "";
    var counter = f.max ? '<span class="counter" data-counter="' + f.name + '">' + String(v).length + "/" + f.max + "</span>" : "";
    var maxAttr = f.max ? ' maxlength="' + f.max + '"' : "";
    var input;
    switch (f.type) {
      case "textarea":
        input = '<textarea id="' + id + '" name="' + f.name + '" rows="' + (f.rows || 4) + '">' + esc(v) + "</textarea>";
        break;
      case "select":
        input = '<select id="' + id + '" name="' + f.name + '">' + f.options.map(function (o) {
          return '<option value="' + o[0] + '"' + (o[0] === v ? " selected" : "") + ">" + o[1] + "</option>";
        }).join("") + "</select>";
        break;
      case "checkbox":
        return '<div class="field check"><label><input type="checkbox" id="' + id + '" name="' + f.name + '"' + (v ? " checked" : "") + " /> " + f.label + "</label>" + hint + "</div>";
      case "number":
        input = '<input id="' + id + '" name="' + f.name + '" type="number" value="' + esc(v === "" ? 0 : v) + '" />';
        break;
      case "datetime":
        input = '<input id="' + id + '" name="' + f.name + '" type="datetime-local" value="' + esc(toLocalInput(v)) + '" />';
        break;
      case "image":
        input =
          '<div class="image-field"><input id="' + id + '" name="' + f.name + '" type="url" placeholder="https://… or upload" value="' + esc(v) + '" />' +
          '<label class="btn small">Upload<input type="file" accept="image/*" data-upload="' + f.name + '" hidden /></label></div>' +
          '<img class="preview" alt="" ' + (v ? 'src="' + esc(v) + '"' : "hidden") + " />";
        break;
      case "images":
        input =
          '<textarea id="' + id + '" name="' + f.name + '" rows="4" placeholder="One image address per line">' + esc(v) + "</textarea>" +
          '<label class="btn small add-upload">Upload and add<input type="file" accept="image/*" multiple data-upload-many="' + f.name + '" hidden /></label>';
        break;
      default:
        input = '<input id="' + id + '" name="' + f.name + '" type="text"' + maxAttr + ' value="' + esc(v) + '" />';
    }
    return '<div class="field" data-field="' + f.name + '"><div class="label-row">' + label + counter + "</div>" + input + hint + '<p class="field-error" hidden></p></div>';
  }

  function editView(key, row) {
    var res = RESOURCES[key];
    var isNew = !row;
    setDirty(false);
    var html =
      '<div class="head"><div><button class="link back" id="back">← ' + res.label + "</button><h1>" + (isNew ? "New " : "Edit ") + res.singular + "</h1></div></div>" +
      '<form class="card form" id="edit-form" novalidate>';
    res.fields.forEach(function (f) {
      html += fieldHtml(f, row ? row[f.name] : f.default);
    });
    html +=
      '<div class="savebar"><span class="dirty" id="dirty-state" hidden>● Unsaved changes</span><span class="spacer"></span>' +
      '<button class="btn" type="button" id="cancel">Cancel</button><button class="btn primary" type="submit" data-save>Save</button></div></form>';
    main().innerHTML = html;
    window.scrollTo(0, 0);

    var form = document.getElementById("edit-form");
    var back = async function () {
      if (await leave()) listView(key);
    };
    document.getElementById("back").addEventListener("click", back);
    document.getElementById("cancel").addEventListener("click", back);

    res.fields.forEach(function (f) {
      if (!f.slugFrom) return;
      var slugInput = form.elements[f.name];
      var source = form.elements[f.slugFrom];
      var touched = !isNew;
      slugInput.addEventListener("input", function () { touched = true; });
      source.addEventListener("input", function () { if (!touched) slugInput.value = slugify(source.value); });
    });

    form.addEventListener("input", function (e) {
      setDirty(true);
      var wrap = e.target.closest(".field");
      if (wrap) clearError(wrap);
      if (e.target.maxLength > 0) {
        var c = form.querySelector('[data-counter="' + e.target.name + '"]');
        if (c) c.textContent = e.target.value.length + "/" + e.target.maxLength;
      }
      if (e.target.type === "url") {
        var preview = e.target.closest(".field").querySelector(".preview");
        if (preview) {
          preview.src = e.target.value;
          preview.hidden = !e.target.value;
        }
      }
    });
    form.addEventListener("change", function (e) {
      if (e.target.type === "checkbox" || e.target.tagName === "SELECT") setDirty(true);
    });

    form.addEventListener("change", async function (e) {
      var single = e.target.getAttribute("data-upload");
      var many = e.target.getAttribute("data-upload-many");
      if (!single && !many) return;
      var files = Array.prototype.slice.call(e.target.files);
      e.target.value = "";
      try {
        var t = await token();
        for (var i = 0; i < files.length; i++) {
          if (files[i].size > 5 * 1024 * 1024) throw new Error(files[i].name + " is larger than 5 MB.");
          toast("Uploading " + files[i].name + "…");
          var url = await api.upload(files[i], t);
          if (single) {
            form.elements[single].value = url;
            var pv = form.elements[single].closest(".field").querySelector(".preview");
            pv.src = url;
            pv.hidden = false;
          } else {
            var area = form.elements[many];
            area.value = (area.value.trim() ? area.value.trim() + "\n" : "") + url;
          }
          setDirty(true);
        }
        toast("Upload complete.");
      } catch (ex) {
        fail(ex);
      }
    });

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var payload = {};
      var firstBad = null;
      res.fields.forEach(function (f) {
        var el = form.elements[f.name];
        var wrap = el.closest(".field");
        var v;
        if (f.type === "checkbox") v = el.checked;
        else if (f.type === "number") v = parseInt(el.value, 10) || 0;
        else if (f.type === "datetime") v = el.value ? new Date(el.value).toISOString() : new Date().toISOString();
        else {
          v = el.value.trim();
          if (!v && !f.required) v = null;
        }
        if (f.required && !v) {
          showError(wrap, f.label + " is required.");
          if (!firstBad) firstBad = el;
        }
        payload[f.name] = v;
      });
      if (firstBad) {
        firstBad.focus();
        firstBad.scrollIntoView({ block: "center", behavior: "smooth" });
        return toast("Please fix the highlighted fields.", true);
      }
      var btn = form.querySelector("[data-save]");
      btn.disabled = true;
      btn.textContent = "Saving…";
      try {
        var t = await token();
        if (isNew) await api.insert(res.table, payload, t);
        else await api.update(res.table, row.id, payload, t);
        setDirty(false);
        toast("Saved.");
        listView(key);
      } catch (ex) {
        btn.disabled = false;
        btn.textContent = "Save";
        if (ex.message === "signed-out") return;
        if (/duplicate key|unique/i.test(ex.message)) {
          var sw = form.querySelector('[data-field="slug"]');
          if (sw) {
            showError(sw, "That URL slug is already used. Choose a different one.");
            form.elements.slug.focus();
          }
        }
        toast(/duplicate key|unique/i.test(ex.message) ? "That URL slug is already used." : ex.message, true);
      }
    });
  }

  function showError(wrap, message) {
    wrap.classList.add("invalid");
    var p = wrap.querySelector(".field-error");
    if (p) {
      p.textContent = message;
      p.hidden = false;
    }
  }

  function clearError(wrap) {
    wrap.classList.remove("invalid");
    var p = wrap.querySelector(".field-error");
    if (p) p.hidden = true;
  }

  /* ------------------------------------------------------------- leads --- */

  function leadValue(col, r) {
    if (col === "created_at") return fmtDate(r.created_at);
    if (col === "estimate") return inr(r.estimate_low) + " – " + inr(r.estimate_high);
    if (col === "category") return categoryLabel(r.category);
    if (col === "status") return statusLabel(r.status);
    if (col === "source") return r.source === "chat" ? "Mistri chat" : "Website form";
    return r[col] == null ? "" : r[col];
  }

  function downloadCsv(name, columns, rows) {
    function q(v) {
      return '"' + String(v).replace(/"/g, '""') + '"';
    }
    var csv = [columns.map(function (c) { return q(c[1]); }).join(",")]
      .concat(rows.map(function (r) { return columns.map(function (c) { return q(leadValue(c[0], r)); }).join(","); }))
      .join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
    a.download = name + "-" + new Date().toISOString().slice(0, 10) + ".csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function leadView(key) {
    var def = LEADS[key];
    main().innerHTML =
      '<div class="head"><h1>' + def.label + '</h1><button class="btn" id="csv" disabled>Export CSV</button></div>' +
      '<div class="toolbar"><input type="search" id="q" placeholder="Search ' + def.label.toLowerCase() + ' by name, phone, email…" /><span class="muted" id="count"></span></div>' +
      '<div id="list" class="card">' + loading() + "</div>";
    var rows;
    try {
      rows = await api.select(key, "select=*&order=created_at.desc", await token());
    } catch (e) {
      if (e.message !== "signed-out") document.getElementById("list").innerHTML = '<p class="error pad">' + esc(e.message) + "</p>";
      return;
    }
    setCount(key, pending(rows));
    var tracked = hasStatus(rows);
    var cols = tracked ? def.columns.slice(0, 1).concat([["status", "Status"]], def.columns.slice(1)) : def.columns;
    if (rows.length && Object.prototype.hasOwnProperty.call(rows[0], "source")) cols = cols.concat([["source", "Source"]]);
    var list = document.getElementById("list");
    var q = document.getElementById("q");
    var csv = document.getElementById("csv");
    csv.disabled = !rows.length;
    csv.addEventListener("click", function () { downloadCsv(key, cols, rows); });
    var stSel = null;
    if (tracked) {
      document.querySelector(".toolbar").insertAdjacentHTML("beforeend",
        '<select id="st" aria-label="Filter by status"><option value="">All statuses</option>' +
        STATUSES.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + "</option>"; }).join("") + "</select>");
      stSel = document.getElementById("st");
      stSel.addEventListener("change", function () { render(); });
    }

    var shortCols = cols.filter(function (c) { return ["message", "scope_labels", "size_label", "package_label", "timeline_label"].indexOf(c[0]) === -1; });

    function render() {
      var term = q.value.trim().toLowerCase();
      var shown = rows.filter(function (r) {
        if (stSel && stSel.value && r.status !== stSel.value) return false;
        return !term || cols.some(function (c) { return String(leadValue(c[0], r)).toLowerCase().indexOf(term) !== -1; });
      });
      document.getElementById("count").textContent = shown.length + (shown.length === 1 ? " submission" : " submissions");
      if (!shown.length) {
        list.innerHTML = '<div class="empty"><p>' + (rows.length ? "Nothing matches “" + esc(q.value) + "”." : "No submissions yet. They appear here as soon as someone uses the form.") + "</p></div>";
        return;
      }
      var html = "<table><thead><tr>" + shortCols.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "<th></th></tr></thead><tbody>";
      shown.forEach(function (r) {
        var fresh = Date.now() - new Date(r.created_at).getTime() < 48 * 3600000;
        html += '<tr class="click" data-id="' + r.id + '">' + shortCols.map(function (c, i) {
          var v = esc(leadValue(c[0], r));
          if (c[0] === "created_at") v = esc(ago(r.created_at)) + (fresh && !tracked ? ' <span class="pill">New</span>' : "");
          if (c[0] === "status") v = '<span class="pill st-' + esc(r.status) + '">' + v + "</span>";
          return "<td>" + v + "</td>";
        }).join("") + '<td class="actions"><button class="link" data-open="' + r.id + '">View</button></td></tr>';
      });
      list.innerHTML = html + "</tbody></table>";
    }
    render();
    q.addEventListener("input", render);

    list.addEventListener("click", function (ev) {
      var tr = ev.target.closest("tr[data-id]");
      if (!tr) return;
      var row = rows.filter(function (r) { return String(r.id) === tr.getAttribute("data-id"); })[0];
      openLead(key, cols, row, function () { leadView(key); });
    });
  }

  function openLead(key, def, r, refresh) {
    var digits = String(r.phone || "").replace(/\D/g, "");
    var wa = digits.length === 10 ? "91" + digits : digits;
    var tracked = Object.prototype.hasOwnProperty.call(r, "status");
    var cols = Array.isArray(def) ? def : def.columns;
    var body = cols.filter(function (c) { return c[0] !== "status"; }).map(function (c) {
      var v = leadValue(c[0], r);
      return '<div class="kv"><dt>' + c[1] + "</dt><dd>" + (v === "" ? "—" : esc(v)) + "</dd></div>";
    }).join("");
    var track = tracked
      ? '<div class="lead-track"><label>Status<select data-status>' + STATUSES.map(function (x) {
          return '<option value="' + x[0] + '"' + (x[0] === r.status ? " selected" : "") + ">" + x[1] + "</option>";
        }).join("") + '</select></label><label>Private notes<textarea data-notes rows="3" placeholder="Call outcome, budget, site visit date…">' + esc(r.notes || "") +
        '</textarea></label><button class="btn small" data-savetrack>Save status &amp; notes</button></div>'
      : '<p class="hint">To track status and notes for each lead, run <code>supabase/lead-status.sql</code> once in Supabase.</p>';
    var m = openModal(
      "<h2>" + esc(r.name) + '</h2><dl class="kvs">' + body + "</dl>" + track +
        '<div class="modal-actions spread"><button class="btn danger-ghost" data-del>Delete</button><span class="grow"></span>' +
        '<a class="btn" href="mailto:' + esc(r.email) + '">Email</a>' +
        '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/' + wa + '">WhatsApp</a>' +
        '<a class="btn primary" href="tel:' + esc(String(r.phone).replace(/[^\d+]/g, "")) + '">Call</a></div>'
    );
    var saveTrack = m.el.querySelector("[data-savetrack]");
    if (saveTrack) {
      saveTrack.addEventListener("click", async function () {
        saveTrack.disabled = true;
        try {
          var notes = m.el.querySelector("[data-notes]").value.trim();
          await api.update(key, r.id, { status: m.el.querySelector("[data-status]").value, notes: notes || null }, await token());
          toast("Saved.");
          m.close();
          refresh();
        } catch (e) {
          saveTrack.disabled = false;
          fail(e);
        }
      });
    }
    m.el.querySelector("[data-del]").addEventListener("click", async function () {
      m.close();
      var ok = await confirmDialog("Delete this submission?", "It will be removed permanently. You may want to export a CSV first.", "Delete", true);
      if (!ok) return;
      try {
        await api.remove(key, r.id, await token());
        toast("Deleted.");
        refresh();
      } catch (e) {
        fail(e);
      }
    });
  }

  /* --------------------------------------------------------- conversations -- */

  async function chatView() {
    main().innerHTML =
      '<div class="head"><div><h1>Conversations</h1><p class="muted">What visitors asked Mistri. Read these regularly, especially in the first weeks, and add or fix answers in Mistri knowledge.</p></div></div>' +
      '<div id="list" class="card">' + loading() + "</div>";
    var rows;
    try {
      rows = await api.select("chat_sessions", "select=*&order=last_at.desc&limit=100", await token());
    } catch (e) {
      if (e.message !== "signed-out") document.getElementById("list").innerHTML = '<p class="error pad">' + esc(e.message) + "</p>";
      return;
    }
    var list = document.getElementById("list");
    if (!rows.length) {
      list.innerHTML = '<div class="empty"><p>No conversations yet. They appear here once visitors start chatting with Mistri.</p></div>';
      return;
    }
    var html = "<table><thead><tr><th>Last message</th><th>Page</th><th>Messages</th><th>Lead</th><th></th></tr></thead><tbody>";
    rows.forEach(function (r) {
      html += '<tr class="click" data-id="' + esc(r.id) + '"><td>' + esc(ago(r.last_at)) + "</td><td>" + esc(r.page || "") + "</td><td>" + (r.message_count || 0) +
        "</td><td>" + (r.lead_saved ? '<span class="pill st-won">Lead saved</span>' : "") + '</td><td class="actions"><button class="link">View</button></td></tr>';
    });
    list.innerHTML = html + "</tbody></table>";
    list.addEventListener("click", function (ev) {
      var tr = ev.target.closest("tr[data-id]");
      if (tr) openChat(tr.getAttribute("data-id"));
    });
  }

  async function openChat(id) {
    var rows;
    try {
      rows = await api.select("chat_messages", "select=role,content,created_at&session_id=eq." + encodeURIComponent(id) + "&order=id.asc", await token());
    } catch (e) {
      return fail(e);
    }
    var body = rows.map(function (m) {
      return '<div class="tr-msg ' + (m.role === "user" ? "u" : "b") + '"><span>' + (m.role === "user" ? "Visitor" : "Mistri") + "</span><p>" + esc(m.content) + "</p></div>";
    }).join("");
    var m = openModal("<h2>Conversation</h2>" + (body || '<p class="muted">No messages.</p>') +
      '<div class="modal-actions spread"><button class="btn danger-ghost" data-del>Delete</button><span class="grow"></span><button class="btn" data-close>Close</button></div>');
    m.el.querySelector("[data-del]").addEventListener("click", async function () {
      m.close();
      var ok = await confirmDialog("Delete this conversation?", "The transcript will be removed permanently.", "Delete", true);
      if (!ok) return;
      try {
        await api.remove("chat_sessions", id, await token());
        toast("Deleted.");
        chatView();
      } catch (e) {
        fail(e);
      }
    });
  }

  /* ------------------------------------------------------ site content ---- */

  var registry = null;
  var saved = {};

  function groupOf(entry) {
    if (entry.kind === "setting") return "settings";
    if (entry.kind === "meta") return "seo";
    if (entry.pages.length > 2) return "global";
    return entry.pages[0];
  }

  async function loadContent() {
    if (!registry) {
      var res = await fetch("/static/data/content-map.json", { cache: "no-store" });
      registry = await res.json();
    }
    var rows = await api.select("site_content", "select=key,value", await token());
    saved = {};
    rows.forEach(function (r) {
      saved[r.key] = r.value;
    });
  }

  function pruneCache(key) {
    try {
      var c = JSON.parse(localStorage.getItem("obs.content.v1") || "null");
      if (c) {
        delete c[key];
        localStorage.setItem("obs.content.v1", JSON.stringify(c));
      }
    } catch (e) {}
  }

  function has(key) {
    return Object.prototype.hasOwnProperty.call(saved, key);
  }

  function cmsField(e) {
    var val = has(e.key) ? saved[e.key] : e.default;
    var label = e.label || (e.kind === "image" ? "Image" : e.kind === "number" ? "Number (originally " + e.default + ")" : preview(e.default, 80));
    var html =
      '<div class="field cms" data-key="' + esc(e.key) + '" data-default="' + esc(e.default) + '" data-search="' + esc((label + " " + val + " " + e.section).toLowerCase()) + '"' + (has(e.key) ? ' data-edited="1"' : "") + ">" +
      '<div class="label-row"><label>' + esc(label) + '<span class="badge"' + (has(e.key) ? "" : " hidden") + ">edited</span></label>" +
      '<button type="button" class="link small-link" data-reset' + (has(e.key) ? "" : " hidden") + ">Reset to original</button></div>";
    if (e.kind === "image") {
      html +=
        '<div class="image-field"><input type="url" value="' + esc(val) + '" />' +
        '<label class="btn small">Upload<input type="file" accept="image/*" hidden /></label></div>' +
        '<img class="preview" alt="" src="' + esc(val) + '" />';
    } else if (val.length > 70 || val.indexOf("\n") !== -1) {
      html += '<textarea rows="' + Math.min(8, Math.max(3, Math.ceil(val.length / 80))) + '">' + esc(val) + "</textarea>";
    } else {
      html += '<input type="' + (e.kind === "number" ? "number" : "text") + '" value="' + esc(val) + '" />';
    }
    return html + "</div>";
  }

  async function contentView(group) {
    var def = CONTENT_GROUPS.filter(function (g) { return g[0] === group; })[0];
    setDirty(false);
    main().innerHTML =
      '<div class="head"><div><h1>' + def[1] + "</h1></div>" +
      '<a class="btn" href="' + def[2] + '" target="_blank" rel="noopener">View page ↗</a></div>' +
      '<div id="list" class="card">' + loading() + "</div>";
    try {
      await loadContent();
    } catch (e) {
      if (e.message !== "signed-out") document.getElementById("list").innerHTML = '<p class="error pad">' + esc(e.message) + "</p>";
      return;
    }

    var entries = registry.filter(function (e) { return groupOf(e) === group; });
    var blocks = [];
    entries.forEach(function (e) {
      var last = blocks[blocks.length - 1];
      if (!last || last.title !== e.section) blocks.push({ title: e.section, items: [] });
      blocks[blocks.length - 1].items.push(e);
    });

    var html =
      '<div class="cms-top"><p class="muted">' + esc(INTRO[group] || "Edit any text, number or image. Leave a field alone to keep the original.") + "</p>" +
      '<div class="toolbar flush"><input type="search" id="q" placeholder="Search this page’s text…" /><label class="check-inline"><input type="checkbox" id="only-edited" /> Edited only</label></div></div>';
    blocks.forEach(function (b) {
      html += '<section class="sec-block"><h2 class="sec" data-sec><span>' + esc(b.title) + '</span><em>' + b.items.length + '</em><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg></h2><div class="sec-fields">' +
        b.items.map(cmsField).join("") + "</div></section>";
    });
    html += '<p class="muted empty-note" id="no-match" hidden>No text matches your search.</p>';
    html += '<div class="savebar"><span class="dirty" id="dirty-state" hidden>● <b id="dirty-count">0</b> unsaved</span><span class="spacer"></span>' +
      '<button class="btn" id="discard" disabled>Discard</button><button class="btn primary" id="save-all" data-save disabled>Save changes</button></div>';

    var list = document.getElementById("list");
    list.innerHTML = '<div class="cms-body">' + (entries.length ? html : '<p class="muted">Nothing to edit here.</p>') + "</div>";

    var saveBtn = document.getElementById("save-all");
    var discard = document.getElementById("discard");
    var dirtyKeys = {};

    function sync() {
      var n = Object.keys(dirtyKeys).length;
      setDirty(n > 0);
      var c = document.getElementById("dirty-count");
      if (c) c.textContent = n;
      saveBtn.disabled = !n;
      discard.disabled = !n;
    }

    function filter() {
      var term = document.getElementById("q").value.trim().toLowerCase();
      var only = document.getElementById("only-edited").checked;
      var any = false;
      list.querySelectorAll(".sec-block").forEach(function (sec) {
        var shown = 0;
        sec.querySelectorAll(".cms").forEach(function (f) {
          var hit = (!term || f.getAttribute("data-search").indexOf(term) !== -1 || (f.querySelector("input:not([type=file]), textarea").value || "").toLowerCase().indexOf(term) !== -1) &&
            (!only || f.getAttribute("data-edited"));
          f.hidden = !hit;
          if (hit) shown++;
        });
        sec.hidden = !shown;
        if (shown) any = true;
        if (term && shown) sec.classList.remove("is-closed");
      });
      document.getElementById("no-match").hidden = any;
    }
    document.getElementById("q").addEventListener("input", filter);
    document.getElementById("only-edited").addEventListener("change", filter);

    list.addEventListener("click", async function (ev) {
      var sec = ev.target.closest("[data-sec]");
      if (sec) return sec.parentNode.classList.toggle("is-closed");
      if (!ev.target.hasAttribute("data-reset")) return;
      var wrap = ev.target.closest(".cms");
      var key = wrap.getAttribute("data-key");
      var original = wrap.getAttribute("data-default");
      try {
        if (has(key)) {
          await api.removeKeys("site_content", [key], await token());
          delete saved[key];
          pruneCache(key);
        }
        wrap.querySelector("input:not([type=file]), textarea").value = original;
        var img = wrap.querySelector(".preview");
        if (img) img.src = original;
        wrap.removeAttribute("data-edited");
        wrap.querySelector(".badge").hidden = true;
        ev.target.hidden = true;
        delete dirtyKeys[key];
        sync();
        toast("Reset to the original.");
      } catch (e) {
        fail(e);
      }
    });

    list.addEventListener("input", function (ev) {
      var wrap = ev.target.closest(".cms");
      if (!wrap || ev.target.type === "file") return;
      dirtyKeys[wrap.getAttribute("data-key")] = true;
      sync();
      var img = wrap.querySelector(".preview");
      if (img) img.src = ev.target.value;
    });

    list.addEventListener("change", async function (ev) {
      if (ev.target.type !== "file" || !ev.target.files.length) return;
      var wrap = ev.target.closest(".cms");
      var file = ev.target.files[0];
      ev.target.value = "";
      try {
        if (file.size > 5 * 1024 * 1024) throw new Error(file.name + " is larger than 5 MB.");
        toast("Uploading " + file.name + "…");
        var url = await api.upload(file, await token());
        wrap.querySelector("input[type=url]").value = url;
        wrap.querySelector(".preview").src = url;
        dirtyKeys[wrap.getAttribute("data-key")] = true;
        sync();
        toast("Uploaded. Click Save changes to publish it.");
      } catch (e) {
        fail(e);
      }
    });

    discard.addEventListener("click", async function () {
      var ok = await confirmDialog("Discard changes?", "Your unsaved edits on this page will be lost.", "Discard", true);
      if (!ok) return;
      dirty = false;
      contentView(group);
    });

    saveBtn.addEventListener("click", async function () {
      var rows = [];
      list.querySelectorAll(".cms").forEach(function (wrap) {
        var key = wrap.getAttribute("data-key");
        if (!dirtyKeys[key]) return;
        var v = wrap.querySelector("input:not([type=file]), textarea").value;
        if (v.trim() === "") return;
        rows.push({ key: key, value: v, updated_at: new Date().toISOString() });
      });
      if (!rows.length) return toast("Nothing to save — empty fields keep the original.");
      saveBtn.disabled = true;
      saveBtn.textContent = "Saving…";
      try {
        await api.upsert("site_content", rows, await token());
        rows.forEach(function (r) { saved[r.key] = r.value; });
        dirty = false;
        toast("Saved. The site shows it straight away.");
        contentView(group);
      } catch (e) {
        saveBtn.disabled = false;
        saveBtn.textContent = "Save changes";
        fail(e);
      }
    });
  }

  /* ---------------------------------------------------------------- boot -- */

  async function start() {
    if (!api.enabled()) return showMessage("Supabase isn't connected", "Add your Project URL and anon key to <code>public/static/js/config.js</code>, then reload this page.");
    if (!api.session()) return showLogin();
    var t = await api.accessToken();
    if (!t) return showLogin("Your session expired. Please sign in again.");
    var isAdmin = false;
    try {
      isAdmin = (await api.rpc("is_admin", t)) === true;
    } catch (e) {
      await api.signOut();
      return showLogin("Could not verify your account. Please sign in again.");
    }
    if (!isAdmin) return showMessage("No admin access", "This account is signed in but isn't listed as an admin. Add it with the SQL in <code>supabase/site-content.sql</code>.", true);
    shell();
    go(current.kind, current.key);
  }

  start();
})();
