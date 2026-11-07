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
      table: "projects",
      order: "order.asc,id.asc",
      columns: [["title", "Title"], ["category", "Category"], ["location", "Location"], ["is_featured", "Featured"], ["order", "Order"]],
      fields: [
        { name: "title", label: "Title", type: "text", required: true },
        { name: "slug", label: "URL slug", type: "text", required: true, slugFrom: "title", hint: "Used in the address: /projects/your-slug" },
        { name: "category", label: "Category", type: "select", options: CATEGORIES, required: true },
        { name: "location", label: "Location", type: "text" },
        { name: "year", label: "Year", type: "text" },
        { name: "summary", label: "Short summary", type: "text", hint: "Shown on cards. Keep under 280 characters." },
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
      table: "services",
      order: "order.asc,id.asc",
      columns: [["name", "Name"], ["tagline", "Tagline"], ["order", "Order"]],
      fields: [
        { name: "name", label: "Name", type: "text", required: true },
        { name: "slug", label: "URL slug", type: "text", required: true, slugFrom: "name", hint: "Must match a project category (construction, interior-design, renovation) to list related projects." },
        { name: "tagline", label: "Tagline", type: "text" },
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
      table: "posts",
      order: "published_at.desc",
      columns: [["title", "Title"], ["author", "Author"], ["is_published", "Published"], ["published_at", "Date"]],
      fields: [
        { name: "title", label: "Title", type: "text", required: true },
        { name: "slug", label: "URL slug", type: "text", required: true, slugFrom: "title", hint: "Used in the address: /blog/your-slug" },
        { name: "excerpt", label: "Excerpt", type: "text", hint: "Shown on cards. Keep under 300 characters." },
        { name: "body", label: "Body", type: "textarea", rows: 14, required: true, hint: "Separate paragraphs with a blank line." },
        { name: "cover_image_url", label: "Cover image", type: "image" },
        { name: "author", label: "Author", type: "text" },
        { name: "is_published", label: "Published", type: "checkbox", default: true },
        { name: "published_at", label: "Publish date", type: "datetime" },
      ],
    },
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

  function toLocalInput(v) {
    var d = v ? new Date(v) : new Date();
    if (isNaN(d)) d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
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

  /* --------------------------------------------------------------- login -- */

  function showLogin(message) {
    app.innerHTML =
      '<div class="login"><form class="card login-card" id="login-form" novalidate>' +
      '<div class="brand"><span class="mark">O</span><span class="word">OneBuildSolution<span class="dot">.</span></span></div>' +
      "<h1>Sign in to the CMS</h1>" +
      (message ? '<p class="notice">' + esc(message) + "</p>" : "") +
      '<label>Email<input type="email" name="email" autocomplete="username" required /></label>' +
      '<label>Password<input type="password" name="password" autocomplete="current-password" required /></label>' +
      '<p class="error" id="login-error" hidden></p>' +
      '<button class="btn primary" type="submit">Sign in</button></form></div>';

    document.getElementById("login-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      var form = e.target;
      var err = document.getElementById("login-error");
      err.hidden = true;
      var btn = form.querySelector("button");
      btn.disabled = true;
      try {
        await api.signIn(form.email.value.trim(), form.password.value);
        await start();
      } catch (ex) {
        err.textContent = /invalid login/i.test(ex.message) ? "Incorrect email or password." : ex.message;
        err.hidden = false;
        btn.disabled = false;
      }
    });
  }

  function showNotConfigured() {
    app.innerHTML =
      '<div class="login"><div class="card login-card"><div class="brand"><span class="mark">O</span><span class="word">OneBuildSolution<span class="dot">.</span></span></div>' +
      "<h1>Supabase isn't connected</h1>" +
      "<p>Add your Project URL and anon key to <code>public/static/js/config.js</code>, then reload this page.</p></div></div>";
  }

  function showNotAdmin() {
    app.innerHTML =
      '<div class="login"><div class="card login-card"><div class="brand"><span class="mark">O</span><span class="word">OneBuildSolution<span class="dot">.</span></span></div>' +
      "<h1>No admin access</h1>" +
      "<p>This account is signed in but isn't listed as an admin. Add it with the SQL at the bottom of <code>supabase/setup.sql</code>.</p>" +
      '<button class="btn" id="signout">Sign out</button></div></div>';
    document.getElementById("signout").addEventListener("click", async function () {
      await api.signOut();
      showLogin();
    });
  }

  /* ---------------------------------------------------------------- shell -- */

  var current = { kind: "resource", key: "projects" };

  function shell() {
    var nav = "";
    Object.keys(RESOURCES).forEach(function (k) {
      nav += '<button data-nav="resource:' + k + '">' + RESOURCES[k].label + "</button>";
    });
    nav += '<p class="nav-label">Site content</p>';
    CONTENT_GROUPS.forEach(function (g) {
      nav += '<button data-nav="content:' + g[0] + '">' + g[1] + "</button>";
    });
    nav += '<p class="nav-label">Leads</p>';
    Object.keys(LEADS).forEach(function (k) {
      nav += '<button data-nav="lead:' + k + '">' + LEADS[k].label + "</button>";
    });
    var session = api.session();
    app.innerHTML =
      '<div class="layout"><aside class="side"><div class="brand light"><span class="mark">O</span><span class="word">OneBuildSolution<span class="dot">.</span></span></div>' +
      '<p class="nav-label">Content</p><nav>' + nav + "</nav>" +
      '<div class="side-foot"><a href="/" target="_blank" rel="noopener">View site ↗</a><span>' + esc(session && session.email) + '</span><button class="link" id="password">Change password</button><button class="link" id="signout">Sign out</button></div></aside>' +
      '<main class="main" id="main"></main></div>';

    app.querySelectorAll("[data-nav]").forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.getAttribute("data-nav").split(":");
        go(parts[0], parts[1]);
      });
    });
    document.getElementById("signout").addEventListener("click", async function () {
      await api.signOut();
      showLogin();
    });
    document.getElementById("password").addEventListener("click", changePassword);
  }

  async function changePassword() {
    var next = prompt("New password (at least 10 characters):");
    if (next === null) return;
    if (next.length < 10) return toast("Use at least 10 characters.", true);
    try {
      await api.changePassword(next, await token());
      toast("Password changed.");
    } catch (e) {
      if (e.message !== "signed-out") toast(e.message, true);
    }
  }

  function go(kind, key) {
    current = { kind: kind, key: key };
    app.querySelectorAll("[data-nav]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-nav") === kind + ":" + key);
    });
    if (kind === "resource") listView(key);
    else if (kind === "content") contentView(key);
    else leadView(key);
  }

  function main() {
    return document.getElementById("main");
  }

  /* ----------------------------------------------------------- list view -- */

  function cell(col, row) {
    var v = row[col];
    if (typeof v === "boolean") return v ? "Yes" : "No";
    if (col === "created_at" || col === "published_at") return esc(fmtDate(v));
    if (col === "category") return esc((CATEGORIES.filter(function (c) { return c[0] === v; })[0] || [0, v])[1]);
    return esc(v);
  }

  async function listView(key) {
    var res = RESOURCES[key];
    main().innerHTML = '<div class="head"><h1>' + res.label + '</h1><button class="btn primary" id="add">Add new</button></div><div id="list" class="card"><p class="muted pad">Loading…</p></div>';
    document.getElementById("add").addEventListener("click", function () {
      editView(key, null);
    });
    var rows;
    try {
      rows = await api.select(res.table, "select=*&order=" + res.order, await token());
    } catch (e) {
      if (e.message !== "signed-out") document.getElementById("list").innerHTML = '<p class="error pad">' + esc(e.message) + "</p>";
      return;
    }
    var html = "<table><thead><tr>" + res.columns.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "<th></th></tr></thead><tbody>";
    if (!rows.length) html += '<tr><td colspan="' + (res.columns.length + 1) + '" class="muted">Nothing here yet.</td></tr>';
    rows.forEach(function (r) {
      html += "<tr>" + res.columns.map(function (c) { return "<td>" + cell(c[0], r) + "</td>"; }).join("") +
        '<td class="actions"><button class="link" data-edit="' + r.id + '">Edit</button><button class="link danger" data-del="' + r.id + '">Delete</button></td></tr>';
    });
    html += "</tbody></table>";
    var list = document.getElementById("list");
    list.innerHTML = html;
    list.querySelectorAll("[data-edit]").forEach(function (b) {
      b.addEventListener("click", function () {
        editView(key, rows.filter(function (r) { return String(r.id) === b.getAttribute("data-edit"); })[0]);
      });
    });
    list.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", async function () {
        if (!confirm("Delete this item permanently?")) return;
        try {
          await api.remove(res.table, b.getAttribute("data-del"), await token());
          toast("Deleted.");
          listView(key);
        } catch (e) {
          if (e.message !== "signed-out") toast(e.message, true);
        }
      });
    });
  }

  /* ------------------------------------------------------------ edit view -- */

  function fieldHtml(f, value) {
    var id = "f-" + f.name;
    var label = '<label for="' + id + '">' + f.label + (f.required ? ' <span class="req">*</span>' : "") + "</label>";
    var hint = f.hint ? '<p class="hint">' + esc(f.hint) + "</p>" : "";
    var v = value == null ? "" : value;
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
        input = '<input id="' + id + '" name="' + f.name + '" type="text" value="' + esc(v) + '" />';
    }
    return '<div class="field">' + label + input + hint + "</div>";
  }

  function editView(key, row) {
    var res = RESOURCES[key];
    var isNew = !row;
    var html = '<div class="head"><h1>' + (isNew ? "New " : "Edit ") + res.label.replace(/s$/, "").toLowerCase() + '</h1><button class="btn" id="back">Back</button></div>' +
      '<form class="card form" id="edit-form" novalidate>';
    res.fields.forEach(function (f) {
      var value = row ? row[f.name] : f.default;
      html += fieldHtml(f, value);
    });
    html += '<p class="error" id="form-error" hidden></p><div class="form-actions"><button class="btn primary" type="submit">Save</button><button class="btn" type="button" id="cancel">Cancel</button></div></form>';
    main().innerHTML = html;

    var form = document.getElementById("edit-form");
    var back = function () { listView(key); };
    document.getElementById("back").addEventListener("click", back);
    document.getElementById("cancel").addEventListener("click", back);

    // Slug follows the title until the editor changes it.
    res.fields.forEach(function (f) {
      if (!f.slugFrom) return;
      var slugInput = form.elements[f.name];
      var source = form.elements[f.slugFrom];
      var touched = !isNew;
      slugInput.addEventListener("input", function () { touched = true; });
      source.addEventListener("input", function () { if (!touched) slugInput.value = slugify(source.value); });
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
            var preview = form.elements[single].closest(".field").querySelector(".preview");
            preview.src = url;
            preview.hidden = false;
          } else {
            var area = form.elements[many];
            area.value = (area.value.trim() ? area.value.trim() + "\n" : "") + url;
          }
        }
        toast("Upload complete.");
      } catch (ex) {
        if (ex.message !== "signed-out") toast(ex.message, true);
      }
    });

    form.addEventListener("input", function (e) {
      if (e.target.type === "url") {
        var preview = e.target.closest(".field").querySelector(".preview");
        if (preview) {
          preview.src = e.target.value;
          preview.hidden = !e.target.value;
        }
      }
    });

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var err = document.getElementById("form-error");
      err.hidden = true;
      var payload = {};
      var missing = [];
      res.fields.forEach(function (f) {
        var el = form.elements[f.name];
        var v;
        if (f.type === "checkbox") v = el.checked;
        else if (f.type === "number") v = parseInt(el.value, 10) || 0;
        else if (f.type === "datetime") v = el.value ? new Date(el.value).toISOString() : new Date().toISOString();
        else {
          v = el.value.trim();
          if (!v && !f.required) v = null;
        }
        if (f.required && !v) missing.push(f.label);
        payload[f.name] = v;
      });
      if (missing.length) {
        err.textContent = "Please fill in: " + missing.join(", ") + ".";
        err.hidden = false;
        return;
      }
      var submitBtn = form.querySelector("[type=submit]");
      submitBtn.disabled = true;
      try {
        var t = await token();
        if (isNew) await api.insert(res.table, payload, t);
        else await api.update(res.table, row.id, payload, t);
        toast("Saved.");
        listView(key);
      } catch (ex) {
        submitBtn.disabled = false;
        if (ex.message === "signed-out") return;
        err.textContent = /duplicate key|unique/i.test(ex.message) ? "That URL slug is already used. Choose a different one." : ex.message;
        err.hidden = false;
      }
    });
  }

  /* ------------------------------------------------------------- leads --- */

  function leadValue(col, r) {
    if (col === "created_at") return fmtDate(r.created_at);
    if (col === "estimate") return inr(r.estimate_low) + " – " + inr(r.estimate_high);
    if (col === "category") return (CATEGORIES.filter(function (c) { return c[0] === r.category; })[0] || [0, r.category])[1];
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
    a.download = name + ".csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function leadView(key) {
    var def = LEADS[key];
    main().innerHTML = '<div class="head"><h1>' + def.label + '</h1><button class="btn" id="csv" disabled>Export CSV</button></div><div id="list" class="card"><p class="muted pad">Loading…</p></div>';
    var rows;
    try {
      rows = await api.select(key, "select=*&order=created_at.desc", await token());
    } catch (e) {
      if (e.message !== "signed-out") document.getElementById("list").innerHTML = '<p class="error pad">' + esc(e.message) + "</p>";
      return;
    }
    var csv = document.getElementById("csv");
    csv.disabled = !rows.length;
    csv.addEventListener("click", function () { downloadCsv(key, def.columns, rows); });

    var html = "<table><thead><tr>" + def.columns.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "<th></th></tr></thead><tbody>";
    if (!rows.length) html += '<tr><td colspan="' + (def.columns.length + 1) + '" class="muted">No submissions yet.</td></tr>';
    rows.forEach(function (r) {
      html += "<tr>" + def.columns.map(function (c) {
        var v = esc(leadValue(c[0], r));
        if (c[0] === "phone") v = '<a href="tel:' + esc(String(r.phone).replace(/\s+/g, "")) + '">' + v + "</a>";
        if (c[0] === "email") v = '<a href="mailto:' + esc(r.email) + '">' + v + "</a>";
        return '<td class="' + (c[0] === "message" || c[0] === "scope_labels" ? "wrap" : "") + '">' + v + "</td>";
      }).join("") + '<td class="actions"><button class="link danger" data-del="' + r.id + '">Delete</button></td></tr>';
    });
    html += "</tbody></table>";
    var list = document.getElementById("list");
    list.innerHTML = html;
    list.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", async function () {
        if (!confirm("Delete this submission permanently?")) return;
        try {
          await api.remove(key, b.getAttribute("data-del"), await token());
          leadView(key);
        } catch (e) {
          if (e.message !== "signed-out") toast(e.message, true);
        }
      });
    });
  }

  /* ------------------------------------------------------ site content ---- */

  var CONTENT_GROUPS = [
    ["settings", "Contact details"],
    ["global", "Menu, footer & banners"],
    ["index", "Home page"],
    ["about", "About page"],
    ["team", "Team page"],
    ["blog", "Journal page"],
    ["contact", "Contact page"],
    ["estimate", "Quote pages"],
    ["seo", "Page titles (SEO)"],
    ["404", "Not-found page"],
  ];

  var INTRO = {
    settings: "Used everywhere on the site: footer, contact section, call buttons and WhatsApp links.",
    global: "Text shared across pages — the menu, footer and call-to-action banner. Change it once and it updates on every page.",
    seo: "The title shown in the browser tab and the description shown on Google.",
  };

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
    var label = e.label || (e.kind === "image" ? "Image" : e.kind === "number" ? "Number" : "Text");
    var html =
      '<div class="field cms" data-key="' + esc(e.key) + '" data-default="' + esc(e.default) + '">' +
      "<label>" + esc(label) + (has(e.key) ? ' <span class="badge">edited</span>' : "") + "</label>";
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
    return html + '<div class="cms-meta"><button type="button" class="link" data-reset>Reset to original</button></div></div>';
  }

  async function contentView(group) {
    var title = CONTENT_GROUPS.filter(function (g) { return g[0] === group; })[0][1];
    main().innerHTML =
      '<div class="head"><h1>' + title + '</h1><button class="btn primary" id="save-all" disabled>Save changes</button></div>' +
      '<div id="list" class="card pad"><p class="muted">Loading…</p></div>';
    try {
      await loadContent();
    } catch (e) {
      if (e.message !== "signed-out") document.getElementById("list").innerHTML = '<p class="error">' + esc(e.message) + "</p>";
      return;
    }

    var entries = registry.filter(function (e) { return groupOf(e) === group; });
    var html = '<p class="muted intro">' + esc(INTRO[group] || "Edit any text, number or image. Leave a field alone to keep the original, or use “Reset to original”.") + "</p>";
    var section = null;
    entries.forEach(function (e) {
      if (e.section !== section) {
        section = e.section;
        html += '<h2 class="sec">' + esc(section) + "</h2>";
      }
      html += cmsField(e);
    });

    var list = document.getElementById("list");
    list.classList.remove("pad");
    list.innerHTML = '<div class="cms-body">' + (entries.length ? html : '<p class="muted">Nothing to edit here.</p>') + "</div>";

    var saveBtn = document.getElementById("save-all");
    var dirty = {};

    list.addEventListener("input", function (ev) {
      var wrap = ev.target.closest(".cms");
      if (!wrap || ev.target.type === "file") return;
      dirty[wrap.getAttribute("data-key")] = true;
      saveBtn.disabled = false;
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
        dirty[wrap.getAttribute("data-key")] = true;
        saveBtn.disabled = false;
        toast("Uploaded. Click Save changes to publish it.");
      } catch (e) {
        if (e.message !== "signed-out") toast(e.message, true);
      }
    });

    list.addEventListener("click", async function (ev) {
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
        var badge = wrap.querySelector(".badge");
        if (badge) badge.remove();
        delete dirty[key];
        toast("Reset to the original.");
      } catch (e) {
        if (e.message !== "signed-out") toast(e.message, true);
      }
    });

    saveBtn.addEventListener("click", async function () {
      var rows = [];
      list.querySelectorAll(".cms").forEach(function (wrap) {
        var key = wrap.getAttribute("data-key");
        if (!dirty[key]) return;
        var v = wrap.querySelector("input:not([type=file]), textarea").value;
        if (v.trim() === "") return;
        rows.push({ key: key, value: v, updated_at: new Date().toISOString() });
      });
      if (!rows.length) return toast("Nothing to save.");
      saveBtn.disabled = true;
      try {
        await api.upsert("site_content", rows, await token());
        rows.forEach(function (r) { saved[r.key] = r.value; });
        toast("Saved. The site shows it straight away.");
        contentView(group);
      } catch (e) {
        saveBtn.disabled = false;
        if (e.message !== "signed-out") toast(e.message, true);
      }
    });
  }

  /* ---------------------------------------------------------------- boot -- */

  async function start() {
    if (!api.enabled()) return showNotConfigured();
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
    if (!isAdmin) return showNotAdmin();
    shell();
    go(current.kind, current.key);
  }

  start();
})();
