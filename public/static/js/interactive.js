/* OneBuildSolution — interactive features:
 *   - instant estimate calculator (home page)
 *   - before / after showcase with drag and tabs
 *   - project filter by Pune area
 * Uses timers rather than animation frames so it also works in background tabs.
 */
(function () {
  "use strict";

  var OBS = (window.OBS = window.OBS || {});
  var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function track(name, params) {
    if (OBS.track) OBS.track(name, params);
  }

  /* --------------------------------------------------------- calculator -- */

  function initCalculator() {
    var root = document.querySelector("[data-estimator]");
    var E = OBS.estimator;
    if (!root || !E) return;

    var tabs = root.querySelector("[data-calc-tabs]");
    var sizes = root.querySelector("[data-calc-sizes]");
    var pkgs = root.querySelector("[data-calc-pkgs]");
    var out = root.querySelector("[data-calc-result]");
    var link = root.querySelector("[data-calc-link]");

    var CATS = [
      ["construction", "Construction"],
      ["interior-design", "Interior design"],
      ["renovation", "Renovation"],
    ];
    var state = { cat: "construction", size: null, pkg: "premium", used: false };
    var shown = null;
    var timer = null;

    function chips(container, items, active, key) {
      container.innerHTML = "";
      items.forEach(function (it) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "calc-chip" + (it[0] === active ? " is-active" : "");
        b.setAttribute("data-" + key, it[0]);
        b.setAttribute("aria-pressed", it[0] === active ? "true" : "false");
        b.textContent = it[1];
        container.appendChild(b);
      });
    }

    function range() {
      var base = E.BASE_RANGES[state.cat][state.size];
      var mult = E.PACKAGES[state.pkg][1];
      var step = state.cat === "construction" ? 50000 : 10000;
      return [Math.round((base[0] * mult) / step) * step, Math.round((base[1] * mult) / step) * step];
    }

    function paint(lo, hi) {
      out.textContent = E.inr(Math.round(lo)) + " – " + E.inr(Math.round(hi));
    }

    function show(target) {
      if (timer) clearInterval(timer);
      if (reduced || !shown) {
        shown = target;
        return paint(target[0], target[1]);
      }
      var from = shown.slice();
      var t0 = Date.now();
      timer = setInterval(function () {
        var p = Math.min(1, (Date.now() - t0) / 450);
        var e = 1 - Math.pow(1 - p, 3);
        paint(from[0] + (target[0] - from[0]) * e, from[1] + (target[1] - from[1]) * e);
        if (p === 1) {
          clearInterval(timer);
          shown = target;
        }
      }, 16);
    }

    function render(resetSize) {
      var sizeItems = Object.keys(E.SIZES[state.cat]).map(function (k) { return [k, E.SIZES[state.cat][k]]; });
      if (resetSize || !state.size || !E.SIZES[state.cat][state.size]) state.size = sizeItems[Math.min(1, sizeItems.length - 1)][0];
      tabs.innerHTML = "";
      CATS.forEach(function (c) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "calc-tab" + (c[0] === state.cat ? " is-active" : "");
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", c[0] === state.cat ? "true" : "false");
        b.setAttribute("data-cat", c[0]);
        b.textContent = c[1];
        tabs.appendChild(b);
      });
      chips(sizes, sizeItems, state.size, "size");
      chips(pkgs, Object.keys(E.PACKAGES).map(function (k) { return [k, E.PACKAGES[k][0]]; }), state.pkg, "pkg");
      link.setAttribute("href", "/estimate/" + state.cat + "?size=" + encodeURIComponent(state.size) + "&package=" + encodeURIComponent(state.pkg));
      show(range());
    }

    root.addEventListener("click", function (e) {
      var t = e.target.closest("[data-cat],[data-size],[data-pkg]");
      if (!t) return;
      if (t.hasAttribute("data-cat")) {
        state.cat = t.getAttribute("data-cat");
        render(true);
      } else if (t.hasAttribute("data-size")) {
        state.size = t.getAttribute("data-size");
        render(false);
      } else {
        state.pkg = t.getAttribute("data-pkg");
        render(false);
      }
      if (!state.used) {
        state.used = true;
        track("calculator_used", { category: state.cat });
      }
    });

    render(true);
  }

  /* ------------------------------------------------------ before / after -- */

  function initCompare() {
    document.querySelectorAll("[data-compare]").forEach(function (box) {
      var input = box.querySelector(".compare-range");
      var touched = false;

      function set(v) {
        v = Math.max(0, Math.min(100, v));
        box.style.setProperty("--pos", v);
        if (input) input.value = v;
      }

      function fromPointer(e) {
        var r = box.getBoundingClientRect();
        set(((e.clientX - r.left) / r.width) * 100);
      }

      if (input) {
        input.addEventListener("input", function () {
          touched = true;
          set(parseFloat(input.value));
        });
      }

      var dragging = false;
      box.addEventListener("pointerdown", function (e) {
        if (e.target === input) return;
        dragging = true;
        touched = true;
        box.setPointerCapture && box.setPointerCapture(e.pointerId);
        fromPointer(e);
      });
      box.addEventListener("pointermove", function (e) {
        if (dragging) fromPointer(e);
      });
      ["pointerup", "pointercancel"].forEach(function (n) {
        box.addEventListener(n, function () {
          dragging = false;
        });
      });

      // A single gentle nudge the first time it is seen, to show it can be dragged.
      if (reduced || !("IntersectionObserver" in window)) return;
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        var steps = [50, 38, 30, 42, 62, 72, 60, 50];
        var i = 0;
        var t = setInterval(function () {
          if (touched || i >= steps.length) return clearInterval(t);
          set(steps[i++]);
        }, 220);
      }, { threshold: 0.6 });
      io.observe(box);
    });

    var tf = document.querySelector("[data-tf]");
    if (!tf) return;
    var tabs = document.querySelectorAll("[data-tf-tab]");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var n = tab.getAttribute("data-tf-tab");
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });
        tf.querySelectorAll("[data-tf-pane]").forEach(function (p) {
          p.hidden = p.getAttribute("data-tf-pane") !== n;
        });
        track("transformation_tab", { index: n });
      });
    });
  }

  /* ----------------------------------------------------------- areas ----- */

  function initAreas() {
    var bar = document.querySelector("[data-areas]");
    var grid = document.querySelector('[data-bind="projects"]');
    if (!bar || !grid) return;
    var active = "";

    function areaOf(card) {
      var span = card.querySelector("div.flex.items-center span");
      return span ? span.textContent.split(",")[0].trim() : "";
    }

    function apply() {
      grid.querySelectorAll("a[data-category]").forEach(function (card) {
        card.classList.toggle("area-hidden", !!active && areaOf(card) !== active);
      });
      bar.querySelectorAll(".area-chip").forEach(function (b) {
        var on = (b.getAttribute("data-area") || "") === active;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    function build() {
      var seen = [];
      grid.querySelectorAll("a[data-category]").forEach(function (card) {
        var a = areaOf(card);
        if (a && seen.indexOf(a) === -1) seen.push(a);
      });
      if (seen.length < 2) {
        bar.hidden = true;
        return;
      }
      bar.innerHTML = '<span class="mr-1 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-concrete/50">Pune areas</span>';
      [["", "All areas"]].concat(seen.map(function (a) { return [a, a]; })).forEach(function (it) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "area-chip";
        b.setAttribute("data-area", it[0]);
        b.textContent = it[1];
        bar.appendChild(b);
      });
      bar.hidden = false;
      if (seen.indexOf(active) === -1) active = "";
      apply();
    }

    bar.addEventListener("click", function (e) {
      var b = e.target.closest(".area-chip");
      if (!b) return;
      active = b.getAttribute("data-area") || "";
      apply();
      track("area_filter", { area: active || "all" });
    });

    build();
    document.addEventListener("obs:projects-rendered", build);
  }

  function boot() {
    initCalculator();
    initCompare();
    initAreas();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
