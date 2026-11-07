/* Applies editable site content saved in Supabase (table site_content).
 *
 * Elements carry data attributes written by the page build:
 *   data-cms       text            data-cms-img   image URL
 *   data-cms-num   counter value   data-site      phone / email / address text
 *   data-site-href phone / email / WhatsApp link targets
 * Saved values are cached so repeat visits render the edited text immediately.
 */
(function () {
  "use strict";

  var OBS = (window.OBS = window.OBS || {});
  var CACHE_KEY = "obs.content.v1";

  function readCache() {
    try {
      return JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    } catch (e) {
      return null;
    }
  }

  function writeCache(map) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(map));
    } catch (e) {}
  }

  function esc(v) {
    return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function setText(el, value) {
    if (el.__cmsOriginal === undefined) el.__cmsOriginal = el.innerHTML;
    var br = /^h[1-6]$/i.test(el.tagName) ? '<br class="hidden sm:block" />' : "<br />";
    el.innerHTML = esc(value).replace(/\r?\n/g, br);
  }

  function restore(el) {
    if (el.__cmsOriginal !== undefined) {
      el.innerHTML = el.__cmsOriginal;
      el.__cmsOriginal = undefined;
      return true;
    }
    return false;
  }

  function digits(v) {
    return String(v).replace(/[^\d+]/g, "");
  }

  function apply(map) {
    map = map || {};
    var rebuilt = [];

    document.querySelectorAll("[data-cms]").forEach(function (el) {
      var key = el.getAttribute("data-cms");
      var masked = !!el.querySelector(".h-line");
      if (Object.prototype.hasOwnProperty.call(map, key)) {
        if (el.__cmsValue === map[key]) return;
        el.__cmsValue = map[key];
        setText(el, map[key]);
        if (masked) {
          el.removeAttribute("data-heading");
          rebuilt.push(el);
        }
      } else if (restore(el) && ((el.__cmsValue = undefined), masked)) {
        rebuilt.push(el);
      }
    });

    document.querySelectorAll("[data-cms-img]").forEach(function (el) {
      var key = el.getAttribute("data-cms-img");
      if (el.__cmsSrc === undefined) el.__cmsSrc = [el.getAttribute("src"), el.getAttribute("srcset")];
      if (Object.prototype.hasOwnProperty.call(map, key) && map[key]) {
        el.setAttribute("src", map[key]);
        el.removeAttribute("srcset");
      } else {
        if (el.__cmsSrc[0]) el.setAttribute("src", el.__cmsSrc[0]);
        if (el.__cmsSrc[1]) el.setAttribute("srcset", el.__cmsSrc[1]);
      }
    });

    document.querySelectorAll("[data-cms-num]").forEach(function (el) {
      var key = el.getAttribute("data-cms-num");
      if (el.__cmsNum === undefined) el.__cmsNum = el.getAttribute("data-count-to");
      var v = Object.prototype.hasOwnProperty.call(map, key) ? map[key] : el.__cmsNum;
      el.setAttribute("data-count-to", v);
    });

    var site = {
      phone: map["site.phone"],
      email: map["site.email"],
      address: map["site.address"],
      whatsapp: map["site.whatsapp"],
    };

    document.querySelectorAll("[data-site]").forEach(function (el) {
      var v = site[el.getAttribute("data-site")];
      if (el.__cmsSite === undefined) el.__cmsSite = el.textContent;
      el.textContent = v || el.__cmsSite;
    });

    document.querySelectorAll("[data-site-href]").forEach(function (el) {
      var kind = el.getAttribute("data-site-href");
      var v = site[kind];
      if (el.__cmsHref === undefined) el.__cmsHref = el.getAttribute("href");
      if (!v) return el.setAttribute("href", el.__cmsHref);
      if (kind === "phone") el.setAttribute("href", "tel:" + digits(v));
      else if (kind === "email") el.setAttribute("href", "mailto:" + v.trim());
      else if (kind === "whatsapp") el.setAttribute("href", el.__cmsHref.replace(/wa\.me\/\d+/, "wa.me/" + String(v).replace(/\D/g, "")));
    });

    var page = document.body && document.body.getAttribute("data-page");
    if (page) {
      var title = map["meta." + page + ".title"];
      if (title) document.title = title;
      var desc = map["meta." + page + ".description"];
      var meta = document.querySelector('meta[name="description"]');
      if (desc && meta) meta.setAttribute("content", desc);
    }

    if (rebuilt.length && OBS.refresh) {
      var seen = [];
      rebuilt.forEach(function (el) {
        if (el.parentNode && seen.indexOf(el.parentNode) === -1) {
          seen.push(el.parentNode);
          OBS.refresh(el.parentNode, false);
        }
      });
    }
  }

  OBS.applyContent = apply;

  // 1. Cached values, immediately (runs before the animation script splits headings).
  apply(readCache());

  // 2. Fresh values from Supabase.
  function load() {
    if (!OBS.api || !OBS.api.enabled()) return;
    OBS.api
      .select("site_content", "select=key,value")
      .then(function (rows) {
        var map = {};
        (rows || []).forEach(function (r) {
          map[r.key] = r.value;
        });
        writeCache(map);
        apply(map);
      })
      .catch(function () {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
