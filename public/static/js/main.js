/* =========================================================================
   OneBuildSolution — site interactions and scroll motion.

   Two independent layers:
   1. Content reveals — IntersectionObserver-free, scroll-position based,
      gated by html.anim so the default state with no JS is fully visible.
   2. Decoration — GSAP: Lenis smooth scroll, marquees, hero divider,
      parallax, counters, process timeline, magnetic buttons. Optional; if
      GSAP fails to load, reveals and content still work.
   ========================================================================= */
(function () {
  "use strict";

  var root = document.documentElement;

  function prefersReducedMotion() {
    return (
      root.classList.contains("reduced-motion") ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    );
  }

  function isTouch() {
    return window.matchMedia && window.matchMedia("(hover: none)").matches;
  }

  var reduced = prefersReducedMotion();
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var lenis = null;

  // Without Alpine, x-show directives are inert and every wizard step would
  // render at once with no way to step between them — fall back to the same
  // long-form layout used when JS is unavailable.
  if (!window.Alpine) root.classList.add("no-alpine");

  initIntroLoader();
  initContactForm();

  if (reduced) {
    root.classList.add("reduced-motion");
  } else {
    root.classList.add("anim");
    initHeadingMasks();
    initReveals();
    if (hasGsap) {
      gsap.registerPlugin(ScrollTrigger);
      lenis = initSmoothScroll();
      initHeroDivider();
      initMarquees();
      initMarqueeSkew();
      initParallax();
      initCounters();
      initProcessTimeline();
      initMagnetic();
      initScrollFill();
      initTilt();
      initHeroCursorParallax();
      window.addEventListener("load", function () {
        ScrollTrigger.refresh();
      });
    }
  }

  initScrollUI();
  initAnchorScroll();

  function initHeadingMasks() {
    document.querySelectorAll(".t-hero, .t-h2, .t-h3").forEach(function (h) {
      if (h.querySelector(".h-line") || h.closest("[data-no-mask]")) return;
      h.removeAttribute("data-reveal");
      h.removeAttribute("data-split");
      var lines = h.innerHTML.split(/<br[^>]*>/i);
      h.innerHTML = lines
        .map(function (l) {
          var words = l
            .split(/(\s+)/)
            .map(function (w) {
              if (w.trim() === "") return w;
              return '<span class="h-word"><span>' + w + "</span></span>";
            })
            .join("");
          return '<span class="h-line">' + words + "</span>";
        })
        .join("");
      h.setAttribute("data-heading", "");
      var i = 0;
      h.querySelectorAll(".h-word > span").forEach(function (s) {
        s.style.transitionDelay = i * 0.045 + "s";
        i++;
      });
    });
  }

  function initScrollFill() {
    document.querySelectorAll("[data-scroll-fill]").forEach(function (el) {
      var words = el.textContent.trim().split(/\s+/);
      el.innerHTML = words
        .map(function (w) {
          return '<span class="fill-word">' + w + "</span>";
        })
        .join(" ");
      var spans = el.querySelectorAll(".fill-word");
      gsap.fromTo(
        spans,
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.1,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 78%", end: "bottom 58%", scrub: true },
        }
      );
    });
  }

  function initHeroCursorParallax() {
    if (isTouch()) return;
    var hero = document.getElementById("hero");
    if (!hero) return;
    var content = hero.querySelector("[data-stagger]");
    hero.addEventListener("mousemove", function (e) {
      var cx = e.clientX / window.innerWidth - 0.5;
      var cy = e.clientY / window.innerHeight - 0.5;
      if (content) gsap.to(content, { x: cx * 14, y: cy * 9, duration: 0.8, ease: "power2.out" });
    });
  }

  function initTilt() {
    if (isTouch()) return;
    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      card.addEventListener("mousemove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(card, {
          rotationY: px * 7,
          rotationX: -py * 7,
          transformPerspective: 900,
          duration: 0.4,
          ease: "power2.out",
        });
      });
      card.addEventListener("mouseleave", function () {
        gsap.to(card, { rotationY: 0, rotationX: 0, duration: 0.6, ease: "power2.out" });
      });
    });
  }

  function initMarqueeSkew() {
    var tracks = Array.prototype.slice.call(
      document.querySelectorAll("[data-marquee]:not([data-no-skew]) .marquee-track")
    );
    if (!tracks.length) return;
    var last = window.scrollY;
    var cur = 0;
    (function loop() {
      var y = window.scrollY;
      cur += (y - last - cur) * 0.2;
      last = y;
      var skew = Math.max(-14, Math.min(14, cur * 0.4));
      for (var i = 0; i < tracks.length; i++) gsap.set(tracks[i], { skewX: skew });
      requestAnimationFrame(loop);
    })();
  }

  // Reveals content on scroll by position rather than IntersectionObserver,
  // so the default (pre-JS) state stays fully visible if this never runs.
  function initReveals() {
    var selector = "[data-reveal],[data-heading],[data-hero-item],[data-reveal-img],[data-mask],[data-curtain]";
    document.querySelectorAll("[data-stagger]").forEach(function (group) {
      var kids = group.querySelectorAll("[data-reveal],[data-reveal-img]");
      Array.prototype.forEach.call(kids, function (k, i) {
        k.style.transitionDelay = Math.min(i * 0.08, 0.48) + "s";
      });
    });
    var pending = Array.prototype.slice.call(document.querySelectorAll(selector));
    function check() {
      var vh = window.innerHeight;
      for (var i = pending.length - 1; i >= 0; i--) {
        var r = pending[i].getBoundingClientRect();
        if (r.top < vh * 0.92 && r.bottom > 0) {
          pending[i].classList.add("in");
          pending.splice(i, 1);
        }
      }
    }
    var ticking = false;
    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(function () {
          ticking = false;
          check();
        });
      }
    }
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("load", function () {
      setTimeout(check, 100);
    });
  }

  function initIntroLoader() {
    var loader = document.querySelector("[data-intro]");
    if (!loader) return;
    if (reduced) {
      if (loader.parentNode) loader.parentNode.removeChild(loader);
      return;
    }
    setTimeout(function () {
      if (loader.parentNode) loader.parentNode.removeChild(loader);
    }, 2100);
  }

  function initSmoothScroll() {
    if (!window.Lenis) return null;
    try {
      var l = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
      l.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(function (t) {
        l.raf(t * 1000);
      });
      gsap.ticker.lagSmoothing(0);
      window.__lenis = l;
      return l;
    } catch (e) {
      return null;
    }
  }

  // Continuously sweeps the hero's structure/design divider back and forth.
  function initHeroDivider() {
    var hero = document.getElementById("hero");
    if (!hero) return;
    var state = { v: 30 };
    var apply = function () {
      hero.style.setProperty("--split", state.v);
    };
    apply();
    var tween = gsap.fromTo(
      state,
      { v: 26 },
      { v: 74, duration: 7, ease: "sine.inOut", repeat: -1, yoyo: true, onUpdate: apply }
    );
    ScrollTrigger.create({
      trigger: hero,
      start: "top bottom",
      end: "bottom top",
      onToggle: function (self) {
        self.isActive ? tween.play() : tween.pause();
      },
    });
  }

  function pauseOffscreen(el, tween) {
    var r = el.getBoundingClientRect();
    if (!(r.top < window.innerHeight && r.bottom > 0)) tween.pause();
    ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom top",
      onToggle: function (self) {
        self.isActive ? tween.play() : tween.pause();
      },
    });
  }

  function initMarquees() {
    document.querySelectorAll("[data-marquee]").forEach(function (m) {
      var track = m.querySelector(".marquee-track");
      if (!track) return;
      track.innerHTML = track.innerHTML + track.innerHTML;
      var dir = m.getAttribute("data-marquee-dir") === "right" ? 1 : -1;
      var speed = parseFloat(m.getAttribute("data-marquee-speed")) || 30;
      gsap.set(track, { xPercent: dir === 1 ? -50 : 0 });
      var tween = gsap.to(track, {
        xPercent: dir === 1 ? 0 : -50,
        duration: speed,
        ease: "none",
        repeat: -1,
      });
      pauseOffscreen(m, tween);
    });
  }

  function initParallax() {
    if (isTouch()) return;
    var hero = document.getElementById("hero");
    if (hero) {
      var bg = hero.querySelectorAll("[data-hero-bg]");
      if (bg.length) {
        gsap.to(bg, {
          yPercent: 12,
          ease: "none",
          force3D: true,
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
        });
      }
    }
    document.querySelectorAll("[data-parallax]").forEach(function (el) {
      var amount = parseFloat(el.getAttribute("data-parallax")) || 10;
      gsap.to(el, {
        yPercent: amount,
        ease: "none",
        force3D: true,
        scrollTrigger: {
          trigger: el.closest("section") || el,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
    });
  }

  function initCounters() {
    document.querySelectorAll("[data-count-to]").forEach(function (el) {
      var end = parseFloat(el.getAttribute("data-count-to")) || 0;
      var proxy = { v: 0 };
      el.textContent = "0";
      ScrollTrigger.create({
        trigger: el,
        start: "top 90%",
        once: true,
        onEnter: function () {
          gsap.to(proxy, {
            v: end,
            duration: 1.8,
            ease: "power2.out",
            onUpdate: function () {
              el.textContent = Math.round(proxy.v).toLocaleString();
            },
          });
        },
      });
    });
  }

  function initProcessTimeline() {
    var section = document.querySelector("[data-process]");
    if (!section) return;
    var lineX = section.querySelector("[data-process-line-x]");
    var lineY = section.querySelector("[data-process-line-y]");
    ScrollTrigger.create({
      trigger: section,
      start: "top 70%",
      end: "bottom 80%",
      scrub: true,
      onUpdate: function (self) {
        var p = self.progress;
        if (lineX) gsap.set(lineX, { scaleX: p });
        if (lineY) gsap.set(lineY, { scaleY: p });
      },
    });
  }

  function initMagnetic() {
    if (isTouch()) return;
    document.querySelectorAll("[data-magnetic]").forEach(function (el) {
      var strength = parseFloat(el.getAttribute("data-magnetic")) || 0.3;
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        gsap.to(el, {
          x: (e.clientX - (r.left + r.width / 2)) * strength,
          y: (e.clientY - (r.top + r.height / 2)) * strength,
          duration: 0.4,
          ease: "power3.out",
        });
      });
      el.addEventListener("mouseleave", function () {
        gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" });
      });
    });
  }

  function initScrollUI() {
    var progress = document.querySelector("[data-scroll-progress]");
    var toTop = document.querySelector("[data-to-top]");
    var nav = document.getElementById("site-nav");
    var hero = document.getElementById("hero");
    var spyTargets = Array.prototype.slice
      .call(document.querySelectorAll("[data-spy]"))
      .map(function (a) {
        var id = a.getAttribute("data-spy");
        var el = id ? document.getElementById(id) : null;
        return el ? { link: a, el: el } : null;
      })
      .filter(Boolean);
    var navSolidFromStart = nav && nav.classList.contains("is-scrolled") && !hero;
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var p = docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0;
      if (progress) progress.style.transform = "scaleX(" + p + ")";
      if (toTop) toTop.classList.toggle("is-visible", y > window.innerHeight * 0.6);
      if (nav && !navSolidFromStart) {
        var threshold = hero ? hero.offsetHeight - 90 : 40;
        nav.classList.toggle("is-scrolled", y > threshold);
      }
      if (spyTargets.length) {
        var marker = y + 140;
        var active = -1;
        for (var i = 0; i < spyTargets.length; i++) {
          if (spyTargets[i].el.offsetTop <= marker) active = i;
        }
        if (docH - y < 80) active = spyTargets.length - 1;
        spyTargets.forEach(function (t, i) {
          t.link.classList.toggle("is-active", i === active);
        });
      }
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();

    if (toTop) {
      toTop.addEventListener("click", function () {
        if (window.__lenis) window.__lenis.scrollTo(0);
        else window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      });
    }
  }

  function initAnchorScroll() {
    document.querySelectorAll('a[href*="#"]').forEach(function (a) {
      var url;
      try {
        url = new URL(a.href, location.href);
      } catch (e) {
        return;
      }
      if (url.pathname !== location.pathname) return;
      var hash = url.hash;
      if (!hash || hash === "#") return;
      a.addEventListener("click", function (e) {
        var target = document.querySelector(hash);
        if (!target) return;
        e.preventDefault();
        if (window.__lenis) {
          window.__lenis.scrollTo(target, {
            offset: -72,
            duration: 1.2,
            easing: function (t) {
              return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
            },
          });
        } else {
          var yy = target.getBoundingClientRect().top + (window.scrollY || 0) - 72;
          window.scrollTo({ top: yy, behavior: reduced ? "auto" : "smooth" });
        }
        history.pushState(null, "", hash);
      });
    });
  }

  function initContactForm() {
    var EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

    function setError(form, field, message) {
      var input = form.querySelector('[name="' + field + '"]');
      var err = form.querySelector('[data-error-for="' + field + '"]');
      if (input) {
        input.classList.toggle("has-error", !!message);
        if (message) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
      }
      if (err) {
        err.textContent = message || "";
        err.hidden = !message;
      }
    }

    function validate(form) {
      var d = new FormData(form);
      var ok = true;
      var name = (d.get("name") || "").trim();
      var email = (d.get("email") || "").trim();
      var phone = (d.get("phone") || "").trim();
      var type = (d.get("project_type") || "").trim();
      var message = (d.get("message") || "").trim();

      if (!name) {
        setError(form, "name", "Please tell us your name.");
        ok = false;
      } else setError(form, "name", "");

      if (!email) {
        setError(form, "email", "An email address is required.");
        ok = false;
      } else if (!EMAIL_RE.test(email)) {
        setError(form, "email", "That email address doesn't look right.");
        ok = false;
      } else setError(form, "email", "");

      if (!phone) {
        setError(form, "phone", "A phone number is required.");
        ok = false;
      } else if ((phone.match(/\d/g) || []).length < 7) {
        setError(form, "phone", "That phone number doesn't look right.");
        ok = false;
      } else setError(form, "phone", "");

      if (!type) {
        setError(form, "project_type", "Please choose a project type.");
        ok = false;
      } else setError(form, "project_type", "");

      if (message.length < 10) {
        setError(form, "message", "Tell us a little more (at least 10 characters).");
        ok = false;
      } else setError(form, "message", "");

      return ok;
    }

    document.addEventListener("input", function (e) {
      var form = e.target.closest && e.target.closest("[data-contact-form]");
      if (!form) return;
      var name = e.target.getAttribute && e.target.getAttribute("name");
      if (name) setError(form, name, "");
    });

    document.addEventListener("submit", async function (e) {
      var form = e.target;
      if (!form.matches || !form.matches("[data-contact-form]")) return;
      e.preventDefault();
      if (!validate(form)) {
        var firstError = form.querySelector(".has-error");
        if (firstError) firstError.focus();
        return;
      }
      var wrapper = document.getElementById("contact-form-wrapper");
      var btn = form.querySelector("[data-submit-btn]");
      var label = form.querySelector("[data-submit-label]");
      var original = label ? label.textContent : "";
      if (btn) btn.disabled = true;
      if (label) label.textContent = "Sending…";
      try {
        var resp = await fetch(form.action, {
          method: "POST",
          body: new FormData(form),
          headers: { "X-Requested-With": "fetch" },
        });
        var html = await resp.text();
        if (wrapper) {
          wrapper.innerHTML = html;
          var success = wrapper.querySelector("[data-contact-success]");
          if (success) {
            success.focus();
            if (window.__lenis) window.__lenis.scrollTo(wrapper, { offset: -100 });
            else wrapper.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
          }
        }
      } catch (err) {
        if (btn) btn.disabled = false;
        if (label) label.textContent = original || "Send enquiry";
        setError(form, "message", "Something went wrong sending your message. Please try again or email us directly.");
      }
    });
  }
})();
